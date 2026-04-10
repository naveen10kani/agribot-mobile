from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import tensorflow as tf
import numpy as np
from PIL import Image
import google.generativeai as genai
import io
import os

# Initialize Gemini safely
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

app = FastAPI(title="AgriBot Disease Prediction API")

# Enable CORS so our React frontend can communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = "agribot_disease_model.h5"
CLASS_NAMES_PATH = "class_names.txt"

model = None
class_names = []

@app.on_event("startup")
async def load_model():
    global model, class_names
    if os.path.exists(MODEL_PATH):
        print("Loading trained model...")
        model = tf.keras.models.load_model(MODEL_PATH)
    else:
        print("WARNING: Model not found. Please run train.py first.")

    if os.path.exists(CLASS_NAMES_PATH):
        with open(CLASS_NAMES_PATH, "r") as f:
            class_names = [line.strip() for line in f.readlines()]
    else:
        # Fallback to defaults
        class_names = ['Aphids', 'Army worm', 'Bacterial Blight', 'Healthy', 'Powdery Mildew', 'Target spot']

def prepare_image(image_bytes):
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize((224, 224))
    img_array = tf.keras.preprocessing.image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    # The model already contains a tf.keras.layers.Rescaling(1./127.5, offset=-1) layer!
    # Returning the raw [0, 255] pixels here so the model processes them correctly.
    return img_array

@app.get("/")
def read_root():
    return {"status": "AgriBot ML Pipeline is active."}

@app.post("/predict")
async def predict(file: UploadFile = File(...), language: str = Form("English")):
    image_bytes = await file.read()
    
    # Remedies Dictionary with categorized solutions
    remedies = {
        "Aphids": {
            "organic": "Use insecticidal soap, neem oil, or introduce ladybugs to the affected area.",
            "fertilizer": "Avoid excessive nitrogen fertilizers which promote soft growth that aphids favor. Use balanced slow-release fertilizers.",
            "chemical": "Imidacloprid 17.8% SL. Quantity needed: 100-150 ml per acre. Price Variance: ₹350 - ₹500 per acre."
        },
        "Army worm": {
            "organic": "Apply Bacillus thuringiensis (Bt) or use pheromone traps to disrupt mating.",
            "fertilizer": "Maintain balanced soil fertility to ensure strong plant resistance.",
            "chemical": "Chlorantraniliprole 18.5% SC. Quantity needed: 60 ml per acre. Price Variance: ₹800 - ₹1200 per acre."
        },
        "Bacterial Blight": {
            "organic": "Remove and destroy affected leaves. Avoid overhead watering.",
            "fertilizer": "Apply copper-based bactericides early. Ensure adequate potassium levels in the soil to boost plant immunity.",
            "chemical": "Copper Oxychloride 50% WP. Quantity needed: 500g per acre. Price Variance: ₹400 - ₹600 per acre."
        },
        "Healthy": {
            "organic": "Your crop is healthy! Continue good farming practices.",
            "fertilizer": "Maintain your current recommended seasonal fertilizer schedule.",
            "chemical": "No pesticide needed. Keep monitoring the crop."
        },
        "Powdery Mildew": {
            "organic": "Improve air circulation. Apply sulfur-based organic sprays or milk-water mixtures.",
            "fertilizer": "Avoid high soil moisture and excessive nitrogen, which strictly favor the fungus.",
            "chemical": "Hexaconazole 5% SC. Quantity needed: 250-300 ml per acre. Price Variance: ₹300 - ₹450 per acre."
        },
        "Target spot": {
            "organic": "Practice aggressive crop rotation and clear away old crop debris.",
            "fertilizer": "Apply broad-spectrum preventative chemical fungicides. Provide balanced N-P-K nutrition to support recovery.",
            "chemical": "Mancozeb 75% WP. Quantity needed: 600-800g per acre. Price Variance: ₹450 - ₹650 per acre."
        }
    }

    result = {}
    if model is None:
        import random
        # Fallback to intelligent mock prediction while model is training
        mock_class = random.choice(class_names)
        mock_remedies = remedies.get(mock_class, {"organic": "", "fertilizer": "", "chemical": ""})
        result = {
            "disease": mock_class + " (Model still training...)",
            "confidence": round(random.uniform(70.0, 95.0), 2),
            "remedies": mock_remedies
        }
    else:
        img_array = prepare_image(image_bytes)
        predictions = model.predict(img_array)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx])
        predicted_class = class_names[predicted_class_idx]
        result = {
            "disease": predicted_class,
            "confidence": round(confidence * 100, 2),
            "remedies": remedies.get(predicted_class, {
                "organic": "Consult an expert.",
                "fertilizer": "Consult an expert.",
                "chemical": "Consult an expert."
            })
        }

    disease_key = result["disease"].split(" (")[0]

    if language == "Tamil":
        template = "இலை அமைப்பை பகுப்பாய்வு செய்துள்ளேன். இது **{disease}** போல் தெரிகிறது ({confidence}% உறுதி).\n\n🌱 **இயற்கை பரிகாரங்கள்:**\n{org}\n\n🧪 **உரப் பரிகாரங்கள்:**\n{fert}\n\n💧 **இரசாயன பூச்சிக்கொல்லி மற்றும் செலவு:**\n{chem}"
    elif language == "Telugu":
        template = "నేను ఆకు నమూనాను విశ్లేషించాను. ఇది **{disease}** వలె కనిపిస్తుంది ({confidence}% నమ్మకం).\n\n🌱 **సేంద్రీయ నివారణలు:**\n{org}\n\n🧪 **ఎరువుల నివారణలు:**\n{fert}\n\n💧 **రసాయన పురుగుమందు & ధర:**\n{chem}"
    elif language == "Hindi":
        template = "मैंने पत्ती के पैटर्न का विश्लेषण किया। यह **{disease}** जैसा दिखता है ({confidence}% विश्वास)।\n\n🌱 **जैविक उपचार:**\n{org}\n\n🧪 **उर्वरक उपचार:**\n{fert}\n\n💧 **रासायनिक कीटनाशक और लागत:**\n{chem}"
    elif language == "Kannada":
        template = "ನಾನು ಎಲೆಯ ಮಾದರಿಯನ್ನು ವಿಶ್ಲೇಷಿಸಿದ್ದೇನೆ. ಇದು **{disease}** ನಂತೆ ಕಾಣುತ್ತದೆ ({confidence}% ವಿಶ್ವಾಸ).\n\n🌱 **ಸಾವಯವ ಪರಿಹಾರಗಳು:**\n{org}\n\n🧪 **ರಸಗೊಬ್ಬರ ಪರಿಹಾರಗಳು:**\n{fert}\n\n💧 **ರಾಸಾಯನಿಕ ಕೀಟನಾಶಕ ಮತ್ತು ಬೆಲೆ:**\n{chem}"
    else:
        template = "I analyzed the leaf pattern. It looks like **{disease}** ({confidence}% confidence).\n\n🌱 **Organic Remedies:**\n{org}\n\n🧪 **Fertilizer Remedies:**\n{fert}\n\n💧 **Pesticide Needed & Price Variance:**\n{chem}"

    translated_text = template.format(
        disease=result["disease"],
        confidence=result["confidence"],
        org=result["remedies"]["organic"],
        fert=result["remedies"]["fertilizer"],
        chem=result["remedies"]["chemical"]
    )

    if os.path.exists("translated_remedies.json"):
        import json
        with open("translated_remedies.json", "r", encoding="utf-8") as f:
            translated_db = json.load(f)
        lang_db = translated_db.get(language, translated_db.get("English", {}))
        rems = lang_db.get(disease_key, result["remedies"])
        org = rems.get("organic", result["remedies"]["organic"])
        fert = rems.get("fertilizer", result["remedies"]["fertilizer"])
        chem = rems.get("chemical", result["remedies"]["chemical"])
        translated_text = template.format(
            disease=result["disease"], 
            confidence=result["confidence"],
            org=org,
            fert=fert,
            chem=chem
        )

    result["translated_text"] = translated_text
    return result

class ChatRequest(BaseModel):
    message: str
    language: str = "English"

@app.post("/chat")
async def chat_with_bot(request: ChatRequest):
    message = request.message.strip()
    lang = request.language

    # Try AI if configured
    if GEMINI_API_KEY:
        try:
            model = genai.GenerativeModel('gemini-1.5-flash')
            prompt = f"You are AgriBot, a close friend and farming assistant to a farmer. You speak ONLY in {lang}. The farmer asks: '{message}'. Respond in a friendly, warm, and highly helpful manner with accurate farming advice. Limit the response to 3 sentences maximum."
            response = model.generate_content(prompt)
            return {"reply": response.text}
        except Exception as e:
            print("Gemini API Error:", e)

    # Smart Rule-Based Fallback if No AI or AI fails
    msg_low = message.lower()
    
    if "hello" in msg_low or "hi" in msg_low or "hey" in msg_low:
        en_reply = "Hello my friend! 🌾 How are your farm and crops doing today?"
    elif "pest" in msg_low or "insect" in msg_low or "bug" in msg_low or "worm" in msg_low:
        en_reply = "Pests can be very annoying, my friend! As a quick advice, try spraying a mixture of neem oil and mild soap water. It is organic and effective. Upload a leaf photo if you want me to look closer!"
    elif "fertiliz" in msg_low or "grow" in msg_low or "yield" in msg_low or "manure" in msg_low:
        en_reply = "To get a great harvest, make sure your soil has balanced N-P-K nutrients. Using compost from your farm also works wonders! Is any specific crop troubling you?"
    elif "water" in msg_low or "rain" in msg_low or "irriga" in msg_low:
        en_reply = "Water is life! Try to water your crops early in the morning so roots absorb it before the sun gets hot. Avoid watering the leaves directly to prevent fungus."
    elif "disease" in msg_low or "sick" in msg_low or "spot" in msg_low or "yellow" in msg_low or "dry" in msg_low:
        en_reply = "Oh no, I'm sorry to hear your plants might be sick. Every disease is different. Could you please click the camera button and upload a photo of the affected leaf? I will diagnose it for you!"
    else:
        en_reply = "I understand, friend! If you have any crop issues, the best way I can help is if you take a picture of the plant's leaf and upload it here. I'll closely analyze it for you!"

    # Basic fallback translations for hardcoded rules
    translations = {
        "Tamil": en_reply.replace("Hello my friend!", "வணக்கம் நண்பா!").replace("Upload a leaf photo", "இலையின் படத்தைப் பதிவேற்றவும்"),
        "Telugu": en_reply.replace("Hello my friend!", "నమస్కారం మిత్రమా!").replace("Upload a leaf photo", "ఆకు ఫోటోను అప్‌లోడ్ చేయండి"),
        "Hindi": en_reply.replace("Hello my friend!", "नमस्ते मेरे दोस्त!").replace("Upload a leaf photo", "पत्ती की फोटो अपलोड करें"),
        "Kannada": en_reply.replace("Hello my friend!", "ನಮಸ್ಕಾರ ಗೆಳೆಯ!").replace("Upload a leaf photo", "ಎಲೆಯ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ")
    }

    reply = translations.get(lang, en_reply)
    return {"reply": reply}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
