import requests

prompt = """
    You are an expert quiz generator. Generate a short 2-question quiz on the topic "Earth" at a "Beginner" level.
    The quiz MUST contain exactly:
    - 1 Fill in the blank question. (type: "fill_in_the_blank", options: null, correct_answer should be a single word/phrase)
    - 1 Multiple choice question. (type: "mcq", options: an array of 4 choices, correct_answer must be exactly one of the choices)
    
    Respond STRICTLY with valid JSON.
"""

payload = {
    "model": "llama3",
    "prompt": prompt,
    "format": "json",
    "stream": False
}

try:
    print("SENDING TO OLLAMA...")
    response = requests.post("http://localhost:11434/api/generate", json=payload, timeout=120)
    print("STATUS:", response.status_code)
    try:
        print("DATA:", response.json())
    except:
        print("RAW:", response.text)
except Exception as e:
    print("ERROR:", str(e))
