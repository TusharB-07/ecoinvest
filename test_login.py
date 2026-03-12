import os
from pymongo import MongoClient
from dotenv import load_dotenv
import bcrypt
from bson.objectid import ObjectId

load_dotenv()

# MongoDB connection
client = MongoClient(os.getenv("MONGODB_URI"))
db = client['climate-tech-db']

def test_login(email, password):
    users = db.users
    user = users.find_one({'email': email})
    
    if not user:
        print(f"User {email} not found in database.")
        return False
    
    print(f"User {email} found.")
    stored_password = user['password']
    print(f"Stored password type: {type(stored_password)}")
    
    if isinstance(stored_password, str):
        stored_password = stored_password.encode('utf-8')
    elif not isinstance(stored_password, bytes):
        stored_password = bytes(stored_password)
    
    try:
        if bcrypt.checkpw(password.encode('utf-8'), stored_password):
            print("Login successful!")
            return True
        else:
            print("Login failed: Incorrect password.")
            return False
    except Exception as e:
        print(f"Error checking password: {e}")
        return False

if __name__ == "__main__":
    test_login("startup1@example.com", "password123")
    client.close()
