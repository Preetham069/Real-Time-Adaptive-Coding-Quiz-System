import requests

prompt = """
    You are an expert quiz generator. Generate a 4-question quiz on the topic "The Solar System".
    Format the output EXACTLY as this JSON payload strictly: {"questions": [{"text": "q", "type": "mcq", "options": ["a", "b", "c", "d"], "correct_answer": "a"}]}
"""
payload = {
    "model": "llama3.2:latest",
    "prompt": prompt,
    "format": "json",
    "stream": False,
}

try:
    response = requests.post(
        "http://localhost:11434/api/generate", json=payload
    )
    print("STATUS:", response.status_code)
    try:
        print("DATA:", response.json())
    except:
        print("RAW:", response.text)
except Exception as e:
    print("ERROR:", str(e))
