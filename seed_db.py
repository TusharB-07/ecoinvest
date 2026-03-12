import os
from pymongo import MongoClient
from dotenv import load_dotenv
import bcrypt
from bson.objectid import ObjectId

load_dotenv()

# MongoDB connection
client = MongoClient(os.getenv("MONGODB_URI"))
db = client['climate-tech-db']

def seed_users():
    users_collection = db.users
    
    # Check if users already exist to prevent duplicates
    if users_collection.count_documents({}) > 0:
        print("Users collection already has data. Skipping user seeding.")
        return

    print("Seeding users...")
    users_data = [
        {
            "name": "Startup User 1",
            "email": "startup1@example.com",
            "password": bcrypt.hashpw("password123".encode('utf-8'), bcrypt.gensalt()),
            "role": "startup"
        },
        {
            "name": "Investor User 1",
            "email": "investor1@example.com",
            "password": bcrypt.hashpw("password123".encode('utf-8'), bcrypt.gensalt()),
            "role": "investor"
        },
        {
            "name": "Startup User 2",
            "email": "startup2@example.com",
            "password": bcrypt.hashpw("password123".encode('utf-8'), bcrypt.gensalt()),
            "role": "startup"
        }
    ]
    users_collection.insert_many(users_data)
    print(f"Seeded {len(users_data)} users.")

def seed_projects():
    projects_collection = db.projects
    
    # Check if projects already exist
    if projects_collection.count_documents({}) > 0:
        print("Projects collection already has data. Skipping project seeding.")
        return

    print("Seeding projects...")
    # Get user IDs for associating projects
    startup1 = db.users.find_one({"email": "startup1@example.com"})
    startup2 = db.users.find_one({"email": "startup2@example.com"})

    if not startup1 or not startup2:
        print("Startup users not found. Please seed users first.")
        return

    projects_data = [
        {
            "startupName": "EcoInnovate Solutions",
            "description": "Developing sustainable waste management technologies.",
            "location": "San Francisco, CA",
            "fundingRequired": "500000",
            "climateImpact": "Reduces landfill waste by 70%",
            "userId": str(startup1['_id'])
        },
        {
            "startupName": "GreenEnergy Tech",
            "description": "Pioneering advanced solar panel efficiency.",
            "location": "Austin, TX",
            "fundingRequired": "1200000",
            "climateImpact": "Increases renewable energy adoption by 30%",
            "userId": str(startup1['_id'])
        },
        {
            "startupName": "AquaPure Systems",
            "description": "Innovative water purification for remote communities.",
            "location": "Denver, CO",
            "fundingRequired": "750000",
            "climateImpact": "Provides clean water to 10,000 people annually",
            "userId": str(startup2['_id'])
        }
    ]
    projects_collection.insert_many(projects_data)
    print(f"Seeded {len(projects_data)} projects.")

def seed_investors():
    investors_collection = db.investors

    # Check if investors already exist
    if investors_collection.count_documents({}) > 0:
        print("Investors collection already has data. Skipping investor seeding.")
        return

    print("Seeding investors...")
    # Get investor user ID
    investor1 = db.users.find_one({"email": "investor1@example.com"})

    if not investor1:
        print("Investor user not found. Please seed users first.")
        return

    investors_data = [
        {
            "name": "Venture Capital Fund A",
            "email": "vc.fund.a@example.com",
            "organization": "Global Green Investments",
            "investmentFocus": "Renewable Energy, Sustainable Agriculture",
            "budgetRange": "1M - 5M USD",
            "preferredSector": "Energy",
            "userId": str(investor1['_id'])
        }
    ]
    investors_collection.insert_many(investors_data)
    print(f"Seeded {len(investors_data)} investors.")

def create_indexes():
    print("Creating indexes...")
    db.users.create_index('email', unique=True)
    db.projects.create_index('userId')
    db.audit_logs.create_index('timestamp')
    print("Indexes created.")

if __name__ == "__main__":
    create_indexes()
    seed_users()
    seed_projects()
    seed_investors()
    client.close()
    print("Database seeding complete.")
