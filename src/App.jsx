import { useState, useRef, useEffect } from 'react';
import { Menu, Plus, Mic, Image as ImageIcon, Camera, Send, X } from 'lucide-react';


function App() {
  const [currentScreen, setCurrentScreen] = useState('language'); // 'language' | 'chat'
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [showCameraOptions, setShowCameraOptions] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [inputText, setInputText] = useState('');
  
  // Pro Subscription State
  const [isPro, setIsPro] = useState(() => localStorage.getItem('agribot_isPro') === 'true');
  const [showPayment, setShowPayment] = useState(false);
  const [upiId, setUpiId] = useState('');
  
  // Daily Limit Tracker
  const [uploadData, setUploadData] = useState(() => {
    const saved = localStorage.getItem('agribot_uploadData');
    return saved ? JSON.parse(saved) : { count: 0, date: new Date().toDateString() };
  });

  // History State
  const [showHistory, setShowHistory] = useState(false);
  const [searchHistory, setSearchHistory] = useState(() => {
    const saved = localStorage.getItem('agribot_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [isListening, setIsListening] = useState(false);
  const [availableVoices, setAvailableVoices] = useState([]);
  
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [showWebcam, setShowWebcam] = useState(false);

  // Chat State
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    localStorage.setItem('agribot_uploadData', JSON.stringify(uploadData));
  }, [uploadData]);

  useEffect(() => {
    localStorage.setItem('agribot_isPro', isPro);
  }, [isPro]);

  const greetings = {
    'English': "Hi there! 🌾 Welcome to Agri Bot, your personal farming assistant! How can I help you today? Feel free to upload a leaf photo, or just say hi!",
    'Tamil': "வணக்கம்! 🌾 அக்ரி பாட் உங்களை வரவேற்கிறது. உங்கள் விவசாய உதவியாளரான நான், எப்படி உங்களுக்கு உதவ முடியும்? நீங்கள் பயிர் இலையை படம் எடுத்து அனுப்பலாம்!",
    'Telugu': "నమస్కారం! 🌾 అగ్రి బాట్ కు స్వాగతం. నేను మీకు ఎలా సహాయపడగలను? మీరు పంట ఆకు యొక్క చిత్రాన్ని తీయవచ్చు!",
    'Hindi': "नमस्ते! 🌾 एग्री बॉट में आपका स्वागत है। मैं आपकी कैसे मदद कर सकता हूँ? कृपया अपनी फसल के पत्ते की तस्वीर अपलोड करें!",
    'Kannada': "ನಮಸ್ಕಾರ! 🌾 ಅಗ್ರಿ ಬಾಟ್‌ಗೆ ಸುಸ್ವಾಗತ. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು? ದಯವಿಟ್ಟು ಎಲೆಯ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ!"
  };

  const textResponses = {
    'English': "I'd love to help! 💚 Please upload an image of the plant leaf if you want a detailed disease prediction!",
    'Tamil': "உதவுவதில் மகிழ்ச்சி! 💚 விரிவான நோய் கணிப்பு வேண்டுமானால் தாவர இலையின் படத்தைப் பதிவேற்றவும்!",
    'Telugu': "సహాయం చేయడానికి సంతోషంగా ఉంది! 💚 మీకు వివరణాత్మక వ్యాధి అంచనా కావాలంటే దయచేసి మొక్క ఆకు యొక్క చిత్రాన్ని అప్‌లోడ్ చేయండి!",
    'Hindi': "मदद करके खुशी होगी! 💚 यदि आप बीमारी की विस्तृत भविष्यवाणी चाहते हैं तो कृपया पौधे के पत्ते की छवि अपलोड करें!",
    'Kannada': "ಸಹಾಯ ಮಾಡಲು ಸಂತೋಷ! 💚 ನೀವು ವಿವರವಾದ ರೋಗದ ಮುನ್ಸೂಚನೆಯನ್ನು ಬಯಸಿದರೆ ದಯವಿಟ್ಟು ಒಮ್ಮೆ ಸಸ್ಯದ ಎಲೆಯ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ!"
  };

  const speakText = (text, overrideLang) => {
    // Filter out emojis and markdown bold tags for cleaner speech
    const cleanText = text.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '').replace(/\*/g, '').replace(/🌱|🧪/g, '');

    const langCodeMap = {
      'English': 'en-IN',
      'Tamil': 'ta-IN',
      'Telugu': 'te-IN',
      'Hindi': 'hi-IN',
      'Kannada': 'kn-IN'
    };
    
    const langCode = langCodeMap[overrideLang || selectedLanguage] || 'en-US';
    const shortLang = langCode.substring(0, 2);

    window.speechSynthesis?.cancel();

    // Use native OS TTS for English 
    if (shortLang === 'en' && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = langCode;
      window.speechSynthesis.speak(utterance);
      return;
    }

    // For local languages (Tamil, Telugu, Kannada, Hindi), strictly use Google Translate TTS
    // This perfectly bypasses missing Windows/OS language packs.
    const words = cleanText.split(' ');
    const chunks = [];
    let currentChunk = '';
    
    for (const word of words) {
      if (currentChunk.length + word.length > 150) {
        chunks.push(currentChunk);
        currentChunk = word + ' ';
      } else {
        currentChunk += word + ' ';
      }
    }
    if (currentChunk.trim().length > 0) chunks.push(currentChunk);

    const playChunk = (index) => {
      if (index >= chunks.length) return;
      const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunks[index].trim())}&tl=${shortLang}&client=gtx`;
      const audio = new Audio(url);
      
      audio.onended = () => playChunk(index + 1);
      
      audio.play().catch(e => {
        console.error("Google TTS failed, falling back to native:", e);
        // Fallback to native if offline
        if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(chunks[index]);
          utterance.lang = langCode;
          utterance.onend = () => playChunk(index + 1);
          window.speechSynthesis.speak(utterance);
        }
      });
    };
    
    playChunk(0);
  };

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const errorMsg = "Microphone feature is blocked or not supported in this browser. Please use Google Chrome or Edge, and allow Microphone access.";
      alert(errorMsg);
      speakText("Speech Recognition is not supported", 'English');
      return;
    }

    const recognition = new SpeechRecognition();
    const langCodeMap = {
      'English': 'en-IN',
      'Tamil': 'ta-IN',
      'Telugu': 'te-IN',
      'Hindi': 'hi-IN',
      'Kannada': 'kn-IN'
    };
    recognition.lang = langCodeMap[selectedLanguage] || 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
    };

    recognition.onspeechend = () => {
      recognition.stop();
      setIsListening(false);
    };

    recognition.onerror = (event) => {
      console.error(event.error);
      setIsListening(false);
    };

    recognition.start();
  };

  // Initialize bot greeting based on language
  const selectLanguage = (lang) => {
    setSelectedLanguage(lang);
    setCurrentScreen('chat');
    const msgText = greetings[lang] || greetings['English'];
    setMessages([
      { 
        id: 1, 
        sender: 'bot', 
        text: msgText 
      }
    ]);
    speakText(msgText, lang);
  };

  const toggleMenu = () => {
    setShowMenu(!showMenu);
    setShowCameraOptions(false);
  };

  const toggleCameraOptions = () => {
    setShowCameraOptions(!showCameraOptions);
    setShowMenu(false);
  };

  const closeOverlays = () => {
    setShowMenu(false);
    setShowCameraOptions(false);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (currentScreen === 'chat') {
      scrollToBottom();
    }
  }, [messages, isTyping, currentScreen]);

  useEffect(() => {
    // Load voices for true localized accents
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };
    if (window.speechSynthesis) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Handle Photo File
  const handlePhotoFile = async (file) => {
    if (!file) return;

    const todayDate = new Date().toDateString();
    let currentCount = uploadData.count;

    // Reset loop if it is a new day
    if (uploadData.date !== todayDate) {
      currentCount = 0;
    }

    if (!isPro && currentCount >= 10) {
      const limitText = "🔒 You have reached the free limit of 10 photos today! Please upgrade to Pro to analyze unlimited leaves.";
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: limitText }]);
      speakText(limitText);
      setShowPayment(true);
      return;
    }
    
    // Increment daily count
    setUploadData({ count: currentCount + 1, date: todayDate });
    
    closeOverlays();
    const imageUrl = URL.createObjectURL(file);
    
    // Add user message with image
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', image: imageUrl }]);
    setIsTyping(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('language', selectedLanguage);
      
      const response = await fetch('https://witty-days-burn.loca.lt/predict', {
        method: 'POST',
        headers: { 'Bypass-Tunnel-Reminder': 'true' },
        body: formData,
      });
      
      const data = await response.json();
      
      if (data.error) {
        const errorText = `⚠️ Error: ${data.error}`;
        setMessages(prev => [...prev, { 
          id: Date.now() + 1, 
          sender: 'bot', 
          text: errorText 
        }]);
        speakText(errorText);
      } else {
        const successText = data.translated_text || `I analyzed the leaf pattern. It looks like **${data.disease}** (${data.confidence}% confidence).\n\n🌱 **Organic Remedies:**\n${data.remedies.organic}\n\n🧪 **Fertilizer Remedies:**\n${data.remedies.fertilizer}\n\n💧 **Pesticide Needed & Price Variance:**\n${data.remedies.chemical}`;
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: 'bot',
          text: successText
        }]);
        speakText(successText);

        // Update Search History
        const newHistItem = {
          id: Date.now(),
          disease: data.disease,
          confidence: data.confidence,
          date: new Date().toLocaleString()
        };
        setSearchHistory(prev => {
          const newHist = [newHistItem, ...prev].slice(0, 50); // Keep max 50 items
          localStorage.setItem('agribot_history', JSON.stringify(newHist));
          return newHist;
        });
      }
    } catch (error) {
      const fallbackText = "Sorry, I couldn't connect to the prediction server. Please ensure the backend is running.";
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: fallbackText
      }]);
      speakText(fallbackText);
    } finally {
      setIsTyping(false);
    }
  };

  const handlePhotoSelect = (e) => {
    handlePhotoFile(e.target.files[0]);
  };

  // Webcam controls
  const startWebcam = async () => {
    closeOverlays();
    // Use native camera behavior on mobile devices
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      cameraInputRef.current?.click();
      return;
    }
    setShowWebcam(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access custom camera. Opening standard photo selector instead.");
      setShowWebcam(false);
      cameraInputRef.current?.click();
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
      
      canvasRef.current.toBlob((blob) => {
        const file = new File([blob], "camera-photo.jpg", { type: "image/jpeg" });
        stopWebcam();
        handlePhotoFile(file);
      }, 'image/jpeg');
    }
  };

  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setShowWebcam(false);
  };

  // Handle Text Send
  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    
    closeOverlays();
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: inputText }]);
    const userMessage = inputText;
    setInputText('');
    setIsTyping(true);

    fetch('https://witty-days-burn.loca.lt/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Bypass-Tunnel-Reminder': 'true'
        },
        body: JSON.stringify({ message: userMessage, language: selectedLanguage })
    })
    .then(res => res.json())
    .then(data => {
        setIsTyping(false);
        const outputText = data.reply || "Sorry, I couldn't process that.";
        setMessages(prev => [...prev, {
            id: Date.now() + 1,
            sender: 'bot',
            text: outputText
        }]);
        speakText(outputText);
    })
    .catch(err => {
        setIsTyping(false);
        const fallbackText = "Sorry, my network is a bit slow. Please make sure the server is running!";
        setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text: fallbackText }]);
        speakText(fallbackText);
    });
  };

  // Handle Enter key
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <>
      <div className="gradient-overlay"></div>
      
      <div className="content-layer">
        {currentScreen === 'language' ? (
          <div className="screen">
            <div className="app-title">AGRI BOT</div>
            <div className="subtitle">Language Selection</div>
            
            <button className="lang-btn" onClick={() => selectLanguage('Tamil')}>
              Tamil <div className="icon-circle">த</div>
            </button>
            <button className="lang-btn" onClick={() => selectLanguage('English')}>
              English <div className="icon-circle">EN</div>
            </button>
            <button className="lang-btn" onClick={() => selectLanguage('Telugu')}>
              Telugu <div className="icon-circle">తె</div>
            </button>
            <button className="lang-btn" onClick={() => selectLanguage('Hindi')}>
              Hindi <div className="icon-circle">अ</div>
            </button>
            <button className="lang-btn" onClick={() => selectLanguage('Kannada')}>
              Kannada <div className="icon-circle">ಕ</div>
            </button>
            <button className="lang-btn" style={{ height: '54px' }} disabled></button>
          </div>
        ) : (
          <div className="screen" style={{ padding: '20px 20px 20px 20px' }}>
            <div className="top-bar">
              <Menu size={32} className="menu-icon" onClick={toggleMenu} />
              <div className="chat-title">CHATBOT</div>
            </div>

            {/* Sidebar Menu Overlay */}
            {showMenu && (
              <div className="sidebar-menu">
                <div className="menu-item" onClick={() => setCurrentScreen('language')}>Language settings</div>
                <div className="menu-item" onClick={() => { setMessages([{id:1, sender:'bot', text:'New chat started. Let me know how I can help! 👨‍🌾'}]); closeOverlays(); }}>New Chat</div>
                {!isPro && (
                  <div className="menu-item" style={{ color: '#FFD700', fontWeight: 'bold' }} onClick={() => { closeOverlays(); setShowPayment(true); }}>⭐ Upgrade to Pro</div>
                )}
                {isPro && (
                  <div className="menu-item" style={{ color: '#4CAF50', fontWeight: 'bold' }}>⭐ Pro Activated</div>
                )}
                <div className="menu-item" onClick={() => { closeOverlays(); setShowHistory(true); }}>History</div>
                <div className="menu-item" style={{ height: '44px' }}></div>
              </div>
            )}

            {/* Chat Messages */}
            <div className="chat-container" onClick={closeOverlays}>
              {messages.map((msg) => (
                <div key={msg.id} className={`message ${msg.sender}`}>
                  {msg.image ? (
                    <img src={msg.image} alt="Uploaded leaf" className="message-image" />
                  ) : (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                  )}
                </div>
              ))}
              
              {isTyping && (
                <div className="typing-indicator">
                  Agri Bot typing <span></span><span></span><span></span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Hidden File Inputs */}
            <input 
              type="file" 
              accept="image/*" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handlePhotoSelect} 
            />
            {/* For mobile browser camera, capture="environment" works */}
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              ref={cameraInputRef} 
              style={{ display: 'none' }} 
              onChange={handlePhotoSelect} 
            />

            {/* Camera Options Overlay */}
            {showCameraOptions && (
              <div className="camera-overlay">
                <div className="camera-option" onClick={() => fileInputRef.current?.click()}>
                  <div className="camera-icon-box">
                    <ImageIcon size={40} />
                  </div>
                  <span>Photos</span>
                </div>
                <div className="camera-option" onClick={startWebcam}>
                  <div className="camera-icon-box">
                    <Camera size={40} />
                  </div>
                  <span>Camera</span>
                </div>
              </div>
            )}

            {/* Custom Webcam Modal for Desktop */}
            {showWebcam && (
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: '#000', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '15px', display: 'flex', justifyContent: 'space-between', color: '#fff', alignItems: 'center' }}>
                  <span>Camera</span>
                  <X size={28} onClick={stopWebcam} style={{ cursor: 'pointer' }} />
                </div>
                <video ref={videoRef} autoPlay playsInline style={{ flex: 1, objectFit: 'cover', width: '100%' }} />
                <canvas ref={canvasRef} style={{ display: 'none' }} />
                <div style={{ display: 'flex', justifyContent: 'center', padding: '30px', backgroundColor: 'rgba(0,0,0,0.5)' }}>
                  <button 
                    onClick={capturePhoto} 
                    style={{ width: '70px', height: '70px', borderRadius: '50%', backgroundColor: '#fff', border: '4px solid #ddd', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <div style={{ width: '54px', height: '54px', borderRadius: '50%', border: '2px solid black' }}></div>
                  </button>
                </div>
              </div>
            )}

            {/* Bottom input bar */}
            <div className="bottom-bar">
              <input 
                type="text" 
                placeholder="Ask Agri Bot" 
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyPress}
                onClick={closeOverlays}
                onFocus={closeOverlays}
              />
              {inputText ? (
                <button className="icon-btn" onClick={handleSendMessage}>
                  <Send size={22} strokeWidth={2.5} />
                </button>
              ) : (
                <button className="icon-btn" onClick={toggleCameraOptions}>
                  <Plus size={26} strokeWidth={2.5} />
                </button>
              )}
              <button className="icon-btn" onClick={startListening}>
                <Mic size={24} strokeWidth={2.5} color={isListening ? "#F44336" : "currentColor"} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Pro Payment Modal */}
      {showPayment && (
        <div className="payment-overlay" style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 2000,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="payment-card" style={{
            backgroundColor: '#1E1E1E', padding: '30px', borderRadius: '15px',
            width: '85%', maxWidth: '350px', display: 'flex', flexDirection: 'column', gap: '15px',
            border: '2px solid #555'
          }}>
            <h2 style={{ color: '#FFD700', margin: 0, textAlign: 'center' }}>⭐ Unlock Pro Features</h2>
            <p style={{ color: '#ddd', fontSize: '14px', textAlign: 'center', margin: '0 0 10px 0', lineHeight: '1.5' }}>
              Get Unlimited Photo Analysis, Ask an Expert, and Detailed Reports by upgrading to <b>Agri Bot Pro</b>.
            </p>
            <input 
              type="text" 
              placeholder="Enter your UPI ID (e.g. 9876543210@paytm)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              style={{
                width: '100%', padding: '14px', borderRadius: '8px', border: '1px solid #444',
                backgroundColor: '#333', color: 'white', boxSizing: 'border-box', fontSize: '15px'
              }}
            />
            <button 
              onClick={() => {
                if(upiId.trim().length > 3 && upiId.includes('@')) {
                  setIsPro(true);
                  setShowPayment(false);
                  setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: '✅ Payment Success! Thank you for upgrading to Agri Bot Pro. You now have full access to voice features! 🎉' }]);
                } else {
                  alert('Please enter a valid UPI ID (e.g. number@bank)');
                }
              }}
              style={{
                backgroundColor: '#4CAF50', color: 'white', padding: '14px', border: 'none',
                borderRadius: '8px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', marginTop: '10px'
              }}
            >
              Verify & Pay ₹99
            </button>
            <button 
              onClick={() => setShowPayment(false)}
              style={{
                backgroundColor: 'transparent', color: '#999', padding: '10px', border: 'none', cursor: 'pointer', fontSize: '14px'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="payment-overlay" style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 2000,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="payment-card" style={{
            backgroundColor: '#1E1E1E', padding: '20px', borderRadius: '15px',
            width: '85%', maxWidth: '400px', maxHeight: '70%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '15px',
            border: '2px solid #555'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ color: '#fff', margin: 0 }}>Search History</h2>
              <X size={24} color="#ddd" style={{ cursor: 'pointer' }} onClick={() => setShowHistory(false)} />
            </div>
            
            {searchHistory.length === 0 ? (
               <p style={{ color: '#aaa', textAlign: 'center', margin: '20px 0' }}>No searches yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {searchHistory.map(item => (
                   <div key={item.id} style={{ backgroundColor: '#333', padding: '12px', borderRadius: '8px' }}>
                     <div style={{ color: '#4CAF50', fontWeight: 'bold', fontSize: '16px' }}>{item.disease} <span style={{color:'#aaa', fontSize:'13px'}}>({item.confidence}%)</span></div>
                     <div style={{ color: '#bbb', fontSize: '12px', marginTop: '5px' }}>{item.date}</div>
                   </div>
                ))}
              </div>
            )}
            
            {searchHistory.length > 0 && (
              <button 
                onClick={() => {
                   if (window.confirm("Clear all history?")) {
                      setSearchHistory([]);
                      localStorage.removeItem('agribot_history');
                   }
                }}
                style={{
                  backgroundColor: 'transparent', color: '#ff4444', padding: '10px', border: '1px solid #555', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', marginTop: '10px'
                }}
              >
                Clear History
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default App;
