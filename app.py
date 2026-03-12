import os
from flask import Flask, render_template, request, jsonify, redirect, url_for, session, abort
from flask_session import Session
from pymongo import MongoClient
from dotenv import load_dotenv
from bson.objectid import ObjectId
import bcrypt
import datetime
import io
import base64
from PIL import Image

from ai_engine import analyze_project

load_dotenv()

base_dir = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__, 
            static_folder='static', 
            template_folder=os.path.join(base_dir, 'templates'))

app.secret_key = os.getenv("SECRET_KEY")
if not app.secret_key:
    # Fallback for local development ONLY if not on Vercel
    if os.getenv("VERCEL"):
        raise ValueError("SECRET_KEY environment variable is required on Vercel")
    app.secret_key = "dev-key-placeholder-change-this"

# Session Hardening
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    PERMANENT_SESSION_LIFETIME=datetime.timedelta(days=7)
)

# MongoDB Setup
MONGODB_URI = os.getenv("MONGODB_URI")
if not MONGODB_URI:
    print("CRITICAL ERROR: MONGODB_URI not found in environment variables!")
    # For local development fallback if .env is missing or broken
    MONGODB_URI = "mongodb://localhost:27017/climate-tech-db"

try:
    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
    print("✅ MongoDB Connection Initialized")
except Exception as e:
    print(f"❌ MongoDB Connection Failed: {e}")

db = client['climate-tech-db']

# Session Configuration (MongoDB)
app.config['SESSION_TYPE'] = 'mongodb'
app.config['SESSION_MONGODB'] = client
app.config['SESSION_MONGODB_DB'] = 'climate-tech-db'
app.config['SESSION_MONGODB_COLLECT'] = 'sessions'
Session(app)

def log_governance_action(admin_id, action, project_id, details):
    """Internal Audit Logging for Financial Transparency"""
    log_entry = {
        'adminId': admin_id,
        'action': action,
        'projectId': project_id,
        'details': details,
        'timestamp': datetime.datetime.utcnow()
    }
    db.audit_logs.insert_one(log_entry)

def optimize_base64_image(base64_str, max_size=(800, 800), quality=70):
    """Backend Image Compression Middleware"""
    if not base64_str or not base64_str.startswith('data:image'):
        return base64_str
    
    try:
        # Split header and data
        header, encoded = base64_str.split(",", 1)
        image_data = base64.b64decode(encoded)
        
        img = Image.open(io.BytesIO(image_data))
        
        # Convert RGBA to RGB if necessary (JPEG doesn't support alpha)
        if img.mode in ("RGBA", "P"):
            img = img.convert("RGB")
            
        # Resize while maintaining aspect ratio
        img.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Save to buffer
        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=quality, optimize=True)
        
        # Encode back to base64
        optimized_encoded = base64.b64encode(buffer.getvalue()).decode('utf-8')
        return f"data:image/jpeg;base64,{optimized_encoded}"
    except Exception as e:
        print(f"Image Optimization Error: {e}")
        return base64_str # Fallback to original

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login')
def login_page():
    return render_template('login.html')

@app.route('/signup')
def signup_page():
    return render_template('signup.html')

@app.route('/dashboard')
def dashboard_page():
    if 'user_id' not in session:
        return redirect(url_for('login_page'))
    return render_template('startup.html') # startup.html is now the unified dashboard

@app.route('/startup')
def startup_page():
    return redirect(url_for('dashboard_page'))

@app.route('/investor')
def investor_page():
    return redirect(url_for('dashboard_page'))

@app.route('/profile-view')
def profile_view_page():
    if 'user_id' not in session:
        return redirect(url_for('login_page'))
    return render_template('profile.html')

@app.route('/signup', methods=['POST'])
def signup():
    users = db.users
    data = request.json
    first_name = data.get('firstName')
    last_name = data.get('lastName')
    email = data.get('email', '').lower()
    password = data.get('password')
    # Default role is now just 'user' for everyone
    role = 'user'

    if not all([first_name, last_name, email, password]):
        return jsonify({'message': 'Missing required fields'}), 400

    if users.find_one({'email': {'$regex': f"^{email}$", '$options': 'i'}}):
        return jsonify({'message': 'Email already exists'}), 409

    name = f"{first_name} {last_name}"
    hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    user_id = users.insert_one({
        'firstName': first_name,
        'lastName': last_name,
        'name': name,
        'email': email,
        'password': hashed_password,
        'role': role
    }).inserted_id
    session['user_id'] = str(user_id)
    session['role'] = role
    return jsonify({'message': 'Account created successfully', 'role': role}), 201

@app.route('/login', methods=['POST'])
def login():
    users = db.users
    data = request.json
    email = data.get('email', '')
    password = data.get('password', '').encode('utf-8')

    # Case-insensitive email lookup
    user = users.find_one({'email': {'$regex': f"^{email}$", '$options': 'i'}})

    if user:
        stored_password = bytes(user['password'])
        if bcrypt.checkpw(password, stored_password):
            session['user_id'] = str(user['_id'])
            # Default to 'user' if role is missing in DB
            session['role'] = user.get('role', 'user')
            return jsonify({'message': 'Login successful', 'role': session['role']}), 200
    
    return jsonify({'message': 'Invalid credentials'}), 401

@app.route('/profile', methods=['GET'])
def get_profile():
    if 'user_id' not in session:
        return jsonify({'message': 'Not logged in'}), 401

    if session.get('user_id') == 'admin_hardcoded_id':
        return jsonify({
            'user_id': 'admin_hardcoded_id',
            'name': 'System Administrator',
            'account_email': 'admin1',
            'role': 'admin'
        }), 200

    try:
        user = db.users.find_one({'_id': ObjectId(session['user_id'])})
        if not user:
            return jsonify({'message': 'User not found'}), 404
    except:
        return jsonify({'message': 'Invalid user ID format'}), 400

    return jsonify({
        'user_id': str(user['_id']),
        'firstName': user.get('firstName', ''),
        'lastName': user.get('lastName', ''),
        'name': user.get('name', ''),
        'account_email': user.get('email', ''), # Login email (Private)
        'contact_email': user.get('contact_email', ''), # Public email
        'role': user.get('role', 'user'),
        'bio': user.get('bio', ''),
        'linkedin': user.get('linkedin', ''),
        'avatar': user.get('avatar', ''),
        'location': user.get('location', ''),
        'company': user.get('company', '')
    }), 200

@app.route('/profile', methods=['POST'])
def update_profile():
    if 'user_id' not in session:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.json
    # Users cannot change their primary account_email here for security
    allowed_fields = ['firstName', 'lastName', 'contact_email', 'bio', 'linkedin', 'location', 'avatar', 'company', 'investmentFocus']
    update_data = {k: v for k, v in data.items() if k in allowed_fields}

    if 'firstName' in update_data and 'lastName' in update_data:
        update_data['name'] = f"{update_data['firstName']} {update_data['lastName']}"
    elif 'firstName' in update_data or 'lastName' in update_data:
        user = db.users.find_one({'_id': ObjectId(session['user_id'])})
        fname = update_data.get('firstName', user.get('firstName', ''))
        lname = update_data.get('lastName', user.get('lastName', ''))
        update_data['name'] = f"{fname} {lname}"

    if 'avatar' in update_data and update_data['avatar']:
        update_data['avatar'] = optimize_base64_image(update_data['avatar'], max_size=(400, 400))

    db.users.update_one(
        {'_id': ObjectId(session['user_id'])},
        {'$set': update_data}
    )
    return jsonify({'message': 'Profile updated successfully'}), 200

@app.route('/profile/<user_id>', methods=['GET'])
def get_public_profile(user_id):
    try:
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            return jsonify({'message': 'User not found'}), 404

        return jsonify({
            'name': user.get('name', 'Anonymous User'),
            'contact_email': user.get('contact_email', 'No public email'), # Only public email
            'bio': user.get('bio', 'No bio provided.'),
            'linkedin': user.get('linkedin', ''),
            'avatar': user.get('avatar', ''),
            'location': user.get('location', ''),
            'role': user.get('role', 'user')
        }), 200
    except:
        return jsonify({'message': 'Invalid user ID'}), 400

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))

@app.route('/projects', methods=['GET'])
def get_projects():
    projects_collection = db.projects
    user_id = request.args.get('user_id') or request.args.get('userId')
    status_filter = request.args.get('status', 'approved')

    if status_filter == 'approved':
        query = {'status': 'approved'}
    else:
        query = {'status': status_filter}
    
    if user_id:
        query.pop('status', None)
        query['userId'] = user_id

    projects = []
    for p in projects_collection.find(query):
        p['_id'] = str(p['_id'])
        
        founder_id = p.get('userId')
        founder = None
        if founder_id == 'admin_hardcoded_id':
             founder = {
                'name': 'System Administrator',
                'avatar': '',
                'contact_email': 'admin1'
            }
        elif founder_id:
            try:
                founder = db.users.find_one({'_id': ObjectId(founder_id)})
            except:
                pass
        
        if founder:
            p['founderName'] = founder.get('name', 'Anonymous Innovator')
            p['founderAvatar'] = founder.get('avatar', '')
            p['founderContact'] = founder.get('contact_email', '')

        if 'aiScore' not in p: p['aiScore'] = 75
        if 'riskLevel' not in p: p['riskLevel'] = 'Low'
        if 'valuation' not in p: p['valuation'] = float(p.get('fundingRequired', 0)) * 5 # Fallback to 5x funding
        if 'scoreBreakdown' not in p: p['scoreBreakdown'] = { "impact": 15, "innovation": 15, "feasibility": 15, "scalability": 15, "market_fit": 15 }
        if 'shortPitch' not in p: p['shortPitch'] = p.get('description', '')[:80] + '...'
        if 'recommendation' not in p: p['recommendation'] = "Standard technical assessment pending."
        if 'investmentThesis' not in p: p['investmentThesis'] = "Venture aligns with high-impact climate goals and standard operational profiles."
        if 'riskFactors' not in p: p['riskFactors'] = ["Market entry risks", "Capital intensity"]

        projects.append(p)
    return jsonify(projects), 200

@app.route('/projects', methods=['POST'])
def submit_project():
    if 'user_id' not in session:
        return jsonify({'message': 'Unauthorized'}), 401

    project_data = request.json
    required = ['startupName', 'description', 'location', 'fundingRequired', 'valuation']

    if not all(field in project_data for field in required):
        return jsonify({'message': 'Missing core fields'}), 400

    ai_results = analyze_project(project_data)
    project_data.update(ai_results)

    project_data['userId'] = session['user_id']
    project_data['status'] = 'pending'

    if 'image' in project_data:
        project_data['image'] = optimize_base64_image(project_data['image'])

    result = db.projects.insert_one(project_data)
    return jsonify({'message': 'Project submitted for review', 'id': str(result.inserted_id), 'role': session['role']}), 201

@app.route('/login/admin', methods=['GET'])
def admin_login_page():
    return render_template('admin-login.html')

@app.route('/login/admin', methods=['POST'])
def admin_login():
    email = request.json.get('email')
    password = request.json.get('password')

    if email == 'admin1' and password == 'tushar':
        session['user_id'] = 'admin_hardcoded_id' 
        session['role'] = 'admin'
        return jsonify({'message': 'Admin login successful', 'role': 'admin'}), 200
    return jsonify({'message': 'Invalid admin credentials'}), 401

@app.route('/admin')
def admin_panel():
    if 'user_id' not in session or session.get('role') != 'admin':
        return redirect(url_for('index'))
    return render_template('admin.html')

@app.route('/admin/projects/pending', methods=['GET'])
def get_pending_projects():
    if 'user_id' not in session or session.get('role') != 'admin':
        return jsonify({'message': 'Unauthorized access'}), 403

    projects_collection = db.projects
    pending_projects = projects_collection.find({'status': 'pending'})
    result = []
    for p in pending_projects:
        p['_id'] = str(p['_id'])
        
        founder_id = p.get('userId')
        founder = None
        if founder_id == 'admin_hardcoded_id':
             founder = {
                'name': 'System Administrator',
                'avatar': '',
                'contact_email': 'admin1'
            }
        elif founder_id:
            try:
                founder = db.users.find_one({'_id': ObjectId(founder_id)})
            except:
                pass
        
        if founder:
            p['founderName'] = founder.get('name', 'Anonymous Innovator')
            p['founderAvatar'] = founder.get('avatar', '')
            p['founderContact'] = founder.get('contact_email', '')

        result.append(p)
    return jsonify(result), 200

@app.route('/admin/projects/<project_id>/status', methods=['POST'])
def update_project_status(project_id):
    if 'user_id' not in session or session.get('role') != 'admin':
        return jsonify({'message': 'Unauthorized access'}), 403

    projects_collection = db.projects
    new_status = request.json.get('status')

    if new_status not in ['approved', 'rejected']:
        return jsonify({'message': 'Invalid status'}), 400

    projects_collection.update_one(
        {'_id': ObjectId(project_id)},
        {'$set': {'status': new_status}}
    )

    log_governance_action(
        admin_id=session.get('user_id'),
        action=f'project_{new_status}',
        project_id=project_id,
        details=f'Venture status changed to {new_status}'
    )

    return jsonify({'message': f'Project status updated to {new_status}'}), 200

@app.route('/projects/<project_id>', methods=['PUT'])
def update_project(project_id):
    if 'user_id' not in session: return jsonify({'message': 'Unauthorized'}), 401
    
    project = db.projects.find_one({'_id': ObjectId(project_id)})
    if not project or project.get('userId') != session['user_id']:
        return jsonify({'message': 'Forbidden: You do not own this project'}), 403
    
    data = request.json
    if 'description' in data or 'climateImpact' in data or 'fundingRequired' in data:
        ai_results = analyze_project(data)
        data.update(ai_results)
    
    if 'image' in data:
        data['image'] = optimize_base64_image(data['image'])
    
    data['status'] = 'pending'
        
    db.projects.update_one({'_id': ObjectId(project_id)}, {'$set': data})
    return jsonify({'message': 'Venture updated successfully'}), 200

@app.route('/projects/<project_id>', methods=['DELETE'])
def delete_project(project_id):
    if 'user_id' not in session: return jsonify({'message': 'Unauthorized'}), 401
    
    project = db.projects.find_one({'_id': ObjectId(project_id)})
    if not project or project.get('userId') != session['user_id']:
        return jsonify({'message': 'Forbidden: You do not own this project'}), 403
    
    db.projects.delete_one({'_id': ObjectId(project_id)})
    return jsonify({'message': 'Venture deleted successfully'}), 200

@app.route('/search/suggestions', methods=['GET'])
def search_suggestions():
    query = request.args.get('q', '').strip()
    if not query:
        return jsonify([])

    regex_query = {'$regex': query, '$options': 'i'}
    suggestions = []
    seen = set()

    projects = db.projects.find({'startupName': regex_query, 'status': 'approved'}).limit(5)
    for p in projects:
        name = p.get('startupName')
        if name and name.lower() not in seen:
            suggestions.append({'type': 'project', 'text': name})
            seen.add(name.lower())

    users = db.users.find({'name': regex_query}).limit(3)
    for u in users:
        name = u.get('name')
        if name and name.lower() not in seen:
            suggestions.append({'type': 'founder', 'text': name})
            seen.add(name.lower())

    categories = db.projects.distinct('solutionType', {'solutionType': regex_query, 'status': 'approved'})
    for cat in categories:
        if cat and cat.lower() not in seen:
            suggestions.append({'type': 'category', 'text': cat})
            seen.add(cat.lower())

    return jsonify(suggestions[:8])

@app.route('/search/results', methods=['GET'])
def search_results():
    query = request.args.get('q', '').strip()
    if not query:
        return jsonify([])

    regex_query = {'$regex': query, '$options': 'i'}
    
    matching_users = db.users.find({'name': regex_query})
    user_ids = [str(u['_id']) for u in matching_users]

    search_filter = {
        '$and': [
            {'status': 'approved'},
            {
                '$or': [
                    {'startupName': regex_query},
                    {'solutionType': regex_query},
                    {'description': regex_query},
                    {'location': regex_query},
                    {'climateImpact': regex_query},
                    {'userId': {'$in': user_ids}}
                ]
            }
        ]
    }

    projects_cursor = db.projects.find(search_filter)
    results = []
    
    for p in projects_cursor:
        p['_id'] = str(p['_id'])
        founder = db.users.find_one({'_id': ObjectId(p.get('userId'))})
        if founder:
            p['founderName'] = founder.get('name', 'Anonymous Innovator')
            p['founderAvatar'] = founder.get('avatar', '')
            p['founderContact'] = founder.get('contact_email', '')
        
        score = 0
        q_lower = query.lower()
        if q_lower in p.get('startupName', '').lower(): score += 10
        if q_lower == p.get('startupName', '').lower(): score += 20
        if q_lower in p.get('founderName', '').lower(): score += 5
        if q_lower in p.get('solutionType', '').lower(): score += 8
        
        p['searchScore'] = score
        results.append(p)

    results.sort(key=lambda x: x.get('searchScore', 0), reverse=True)

    return jsonify(results)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
