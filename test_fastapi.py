import requests

base_url = "http://localhost:8000"
payload = {"topic": "Earth", "difficulty": "Beginner"}

print("Triggering quiz generation via FastAPI...")
r_gen = requests.post(f"{base_url}/quizzes/generate", json=payload, timeout=120)
print("FASTAPI STATUS:", r_gen.status_code)
print("FASTAPI RESPONSE:", r_gen.text)
