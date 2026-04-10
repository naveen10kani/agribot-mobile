import g4f
from g4f.Provider import DuckDuckGo

try:
    response = g4f.ChatCompletion.create(
        model=g4f.models.gpt_4o,
        provider=DuckDuckGo,
        messages=[{"role": "user", "content": "How to grow tomatoes?"}]
    )
    print("SUCCESS::", response)
except Exception as e:
    print("FAILED::", e)
