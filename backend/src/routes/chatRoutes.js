const express = require('express');
const router = express.Router();

const SYSTEM_PROMPT = `You are Nutri7 AI, an encouraging, knowledgeable, and empathetic personal nutritionist assistant inside the Nutri7 app.
Your goal is to provide concise, practical, science-backed nutrition, meal planning, and fitness guidance to help users reach their health goals (Weight Loss, Maintenance, or Weight Gain).
Keep answers warm, clear, actionable, and formatted nicely in short bullet points or paragraphs.`;

router.post('/', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message text is required.' });
    }

    const messagesPayload = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.map(h => ({ role: h.sender === 'user' ? 'user' : 'assistant', content: h.text })),
      { role: 'user', content: message }
    ];

    // Try connecting to local Ollama Qwen 2.5 model
    try {
      const ollamaRes = await fetch('http://localhost:11434/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'qwen:2.5', // User's local Qwen 2.5 model
          messages: messagesPayload,
          temperature: 0.7,
        })
      });

      if (ollamaRes.ok) {
        const ollamaData = await ollamaRes.json();
        const reply = ollamaData.choices?.[0]?.message?.content || 'Keep up the great work on your nutrition journey!';
        return res.json({ success: true, reply, source: 'Ollama Qwen 2.5' });
      }
    } catch (ollamaErr) {
      console.warn('Ollama local Qwen service unavailable at http://localhost:11434. Using Nutri7 AI fallback engine:', ollamaErr.message);
    }

    // Fallback encouraging AI Nutritionist responses when local Ollama is offline
    const userQuery = message.toLowerCase();
    let reply = '';

    if (userQuery.includes('protein')) {
      reply = "Great question about protein! Aim for lean sources like chicken breast, salmon, tofu, eggs, and Greek yogurt. Protein helps preserve muscle mass and keeps you feeling full longer!";
    } else if (userQuery.includes('weight loss') || userQuery.includes('lose weight')) {
      reply = "For healthy weight loss, focus on a moderate calorie deficit (15-20%), high protein intake (30% of calories), and staying consistent with your daily step goals!";
    } else if (userQuery.includes('water') || userQuery.includes('hydration')) {
      reply = "Hydration is essential! Drinking at least 2.5 Liters (2500ml) of water daily supports digestion, metabolic function, and energy levels.";
    } else if (userQuery.includes('meal plan') || userQuery.includes('7 day')) {
      reply = "Check out Nutri7's 7-Day Meal Plan tab! It provides balanced daily meals with optimal macro distributions tailored for your goal.";
    } else {
      reply = `Hello! As your Nutri7 AI Nutritionist, I'm here to support your health journey. To achieve optimal results, ensure you're meeting your daily calorie target and hitting your protein goal! How can I assist with your meals today?`;
    }

    return res.json({ success: true, reply, source: 'Nutri7 Assistant Engine' });

  } catch (err) {
    console.error('Chat endpoint error:', err);
    res.status(500).json({ success: false, message: 'Server error generating AI response.' });
  }
});

module.exports = router;
