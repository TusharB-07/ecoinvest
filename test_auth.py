import requests
import time
import subprocess

def test_auth():
    print("Testing signup and login flows...")
    s = requests.Session()
    
    # Try to sign up
    res = s.post('http://localhost:5000/signup', json={
        'firstName': 'Test',
        'lastName': 'User',
        'email': 'test_auth_check@test.com',
        'password': 'password123'
    })
    print("Signup Status:", res.status_code)
    try:
        print("Signup Response:", res.json())
    except:
        print("Signup Response Text:", res.text)

    # Try to log in
    res = s.post('http://localhost:5000/login', json={
        'email': 'test_auth_check@test.com',
        'password': 'password123'
    })
    print("Login Status:", res.status_code)
    try:
        print("Login Response:", res.json())
    except:
        print("Login Response Text:", res.text)

if __name__ == "__main__":
    test_auth()
