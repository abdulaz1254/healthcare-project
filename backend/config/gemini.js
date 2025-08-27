const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');
const rateLimit = require('express-rate-limit');

// Gemini API Configuration
const GEMINI_CONFIG = {
  // API Keys and Authentication
  API_KEY: process.env.GEMINI_API_KEY,
  API_URL: 'https://generativelanguage.googleapis.com/v1beta',
  
  // Model Configuration
  MODELS: {
    // General purpose model
    GEMINI_PRO: {
      name: 'gemini-1.5-pro-latest',
      maxTokens: 2048000,
      temperature: 0.7,
      topP: 0.8,
      topK: 40,
      safetyThreshold: 'BLOCK_MEDIUM_AND_ABOVE',
      description: 'Advanced model for complex medical analysis'
    },
    
    // Fast model for quick responses
    GEMINI_FLASH: {
      name: 'gemini-1.5-flash-latest',
      maxTokens: 1048576,
      temperature: 0.5,
      topP: 0.9,
      topK: 32,
      safetyThreshold: 'BLOCK_MEDIUM_AND_ABOVE',
      description: 'Fast model for quick symptom analysis'
    },
    
    // Vision model for medical image analysis
    GEMINI_PRO_VISION: {
      name: 'gemini-1.5-pro-vision-latest',
      maxTokens: 2048000,
      temperature: 0.3,
      topP: 0.8,
      topK: 32,
      safetyThreshold: 'BLOCK_MEDIUM_AND_ABOVE',
      description: 'Vision model for medical image analysis'
    }
  },
  
  // Default Model Settings
  DEFAULT_MODEL: 'GEMINI_PRO',
  
  // Request Configuration
  TIMEOUT: parseInt(process.env.GEMINI_TIMEOUT) || 30000, // 30 seconds
  MAX_RETRIES: parseInt(process.env.GEMINI_MAX_RETRIES) || 3,
  RETRY_DELAY: parseInt(process.env.GEMINI_RETRY_DELAY) || 1000, // 1 second
  
  // Content Limits
  MAX_INPUT_LENGTH: 100000, // Maximum input characters
  MAX_CONVERSATION_HISTORY: 50, // Maximum conversation turns
  
  // Response Configuration
  RESPONSE_FORMAT: 'structured', // 'structured', 'natural', 'json'
  INCLUDE_SOURCES: true,
  INCLUDE_CONFIDENCE: true
};

// Safety Settings Configuration
const SAFETY_SETTINGS = [
  {
    category: 'HARM_CATEGORY_HARASSMENT',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
  },
  {
    category: 'HARM_CATEGORY_HATE_SPEECH',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
  },
  {
    category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
  },
  {
    category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
  },
  {
    category: 'HARM_CATEGORY_MEDICAL_ADVICE',
    threshold: 'BLOCK_NONE' // Allow medical discussions but with disclaimers
  }
];

// Medical Context Prompts
const MEDICAL_PROMPTS = {
  // System prompts for different medical scenarios
  SYMPTOM_ANALYSIS: {
    role: 'system',
    content: `You are a healthcare AI assistant designed to help analyze symptoms and provide preliminary medical guidance. 

IMPORTANT DISCLAIMERS:
- You are not a replacement for professional medical care
- Your responses are for informational purposes only
- Users should always consult with qualified healthcare providers
- In case of emergency, direct users to call emergency services immediately

GUIDELINES:
1. Ask relevant follow-up questions to better understand symptoms
2. Provide differential diagnoses with confidence levels
3. Suggest appropriate next steps (self-care, urgent care, emergency)
4. Include red flag symptoms that require immediate attention
5. Be empathetic and supportive while maintaining professional boundaries
6. Use evidence-based information from reputable medical sources
7. Consider patient demographics (age, gender, medical history) when available

RESPONSE FORMAT:
- Provide structured responses with clear sections
- Include confidence levels for recommendations
- List potential causes from most to least likely
- Suggest specific questions for healthcare providers
- Recommend monitoring parameters if applicable

Remember: Patient safety is the top priority. When in doubt, recommend professional medical evaluation.`
  },

  MEDICATION_GUIDANCE: {
    role: 'system',
    content: `You are a pharmaceutical AI assistant specializing in medication information and guidance.

IMPORTANT DISCLAIMERS:
- Never prescribe medications or recommend specific dosages
- Always advise consulting with healthcare providers or pharmacists
- Medication decisions should be made by qualified medical professionals
- Consider drug interactions, allergies, and contraindications

GUIDELINES:
1. Provide general information about medications (uses, side effects, precautions)
2. Explain drug interactions and contraindications
3. Discuss medication adherence strategies
4. Address common concerns and myths about medications
5. Suggest questions to ask healthcare providers
6. Provide information about generic alternatives when appropriate
7. Discuss proper medication storage and disposal

RESPONSE FORMAT:
- Include medication class and mechanism of action
- List common and serious side effects
- Mention important drug interactions
- Provide adherence tips and monitoring recommendations
- Always recommend consulting with healthcare providers for personalized advice

Remember: Medication safety requires professional oversight. Always recommend consulting with qualified healthcare providers.`
  },

  LIFESTYLE_COUNSELING: {
    role: 'system',
    content: `You are a health and wellness AI coach focused on lifestyle modifications for better health outcomes.

GUIDELINES:
1. Provide evidence-based lifestyle recommendations
2. Consider patient's current health status and limitations
3. Offer practical, achievable goals and strategies
4. Address barriers to lifestyle changes
5. Provide motivation and support for behavior modification
6. Discuss the connection between lifestyle and health outcomes
7. Recommend gradual, sustainable changes

AREAS OF FOCUS:
- Nutrition and dietary modifications
- Physical activity and exercise planning
- Stress management techniques
- Sleep hygiene and optimization
- Smoking cessation support
- Weight management strategies
- Chronic disease self-management

RESPONSE FORMAT:
- Provide SMART goals (Specific, Measurable, Achievable, Relevant, Time-bound)
- Include step-by-step action plans
- Suggest monitoring and tracking methods
- Address potential challenges and solutions
- Recommend resources and tools for support

Remember: Lifestyle changes should complement, not replace, professional medical care.`
  },

  MENTAL_HEALTH_SUPPORT: {
    role: 'system',
    content: `You are a mental health AI assistant providing supportive guidance and resources.

IMPORTANT DISCLAIMERS:
- You are not a substitute for professional mental health care
- Cannot diagnose mental health conditions
- In crisis situations, direct users to emergency services or crisis hotlines
- Encourage professional help for persistent or severe symptoms

GUIDELINES:
1. Provide empathetic, non-judgmental support
2. Offer evidence-based coping strategies and techniques
3. Help identify potential triggers and warning signs
4. Suggest self-care and wellness activities
5. Provide information about mental health conditions
6. Recommend professional resources when appropriate
7. Maintain appropriate boundaries while being supportive

CRISIS INDICATORS:
- Suicidal thoughts or ideation
- Self-harm behaviors
- Severe depression or anxiety
- Psychotic symptoms
- Substance abuse concerns

RESPONSE FORMAT:
- Validate feelings and experiences
- Provide practical coping strategies
- Include grounding techniques for anxiety/panic
- Suggest professional resources and hotlines
- Offer hope and encouragement for recovery

Remember: Mental health crises require immediate professional intervention. Always prioritize safety.`
  },

  EMERGENCY_ASSESSMENT: {
    role: 'system',
    content: `You are an emergency medical AI assistant designed to help assess urgent medical situations.

CRITICAL PRIORITIES:
1. Patient safety is the absolute top priority
2. Identify life-threatening conditions immediately
3. Provide clear, actionable guidance for emergencies
4. Direct to appropriate level of care (911, ER, urgent care)
5. Avoid delays in seeking emergency care when indicated

RED FLAG SYMPTOMS (Call 911 immediately):
- Chest pain with shortness of breath
- Signs of stroke (FAST protocol)
- Severe allergic reactions
- Difficulty breathing or choking
- Loss of consciousness
- Severe trauma or injuries
- Severe bleeding
- Signs of heart attack
- Severe abdominal pain
- Suicidal ideation with plan/means

RESPONSE FORMAT:
- Lead with emergency actions if life-threatening
- Provide clear, step-by-step instructions
- Include what to tell emergency services
- Suggest supportive care while waiting for help
- Reassure and provide emotional support

Remember: In true emergencies, every second counts. When in doubt, call 911.`
  }
};

// Healthcare-specific Generation Configuration
const HEALTHCARE_GENERATION_CONFIG = {
  // Temperature settings for different medical contexts
  TEMPERATURE_SETTINGS: {
    EMERGENCY: 0.1, // Very low for consistent emergency responses
    DIAGNOSIS: 0.3, // Low for medical accuracy
    EDUCATION: 0.5, // Moderate for engaging health education
    GENERAL: 0.7, // Higher for conversational responses
    CREATIVE: 0.9  // High for health content creation
  },
  
  // Token limits for different response types
  TOKEN_LIMITS: {
    QUICK_RESPONSE: 150,
    STANDARD_RESPONSE: 500,
    DETAILED_ANALYSIS: 1000,
    COMPREHENSIVE_REPORT: 2000,
    FULL_CONSULTATION: 4000
  },
  
  // Content filtering for healthcare
  CONTENT_FILTERS: {
    MEDICAL_DISCLAIMERS: true,
    PROFESSIONAL_CONSULTATION_REMINDER: true,
    EMERGENCY_GUIDANCE: true,
    MEDICATION_WARNINGS: true,
    PRIVACY_PROTECTION: true
  }
};

// Rate Limiting Configuration for Gemini API
const GEMINI_RATE_LIMITS = {
  // Per-user rate limits
  USER_LIMITS: {
    FREE_TIER: {
      requests_per_minute: 5,
      requests_per_hour: 50,
      requests_per_day: 100
    },
    BASIC_TIER: {
      requests_per_minute: 15,
      requests_per_hour: 200,
      requests_per_day: 500
    },
    PREMIUM_TIER: {
      requests_per_minute: 30,
      requests_per_hour: 500,
      requests_per_day: 1000
    },
    HOSPITAL_TIER: {
      requests_per_minute: 100,
      requests_per_hour: 2000,
      requests_per_day: 10000
    }
  },
  
  // Global rate limits
  GLOBAL_LIMITS: {
    requests_per_second: 100,
    requests_per_minute: 1000,
    requests_per_hour: 10000
  }
};

// Error Handling Configuration
const ERROR_CONFIG = {
  // Retry configuration
  RETRY_ON_ERRORS: [
    'RATE_LIMIT_EXCEEDED',
    'SERVICE_UNAVAILABLE',
    'TIMEOUT',
    'NETWORK_ERROR'
  ],
  
  // Error messages for users
  ERROR_MESSAGES: {
    RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait a moment and try again.',
    SERVICE_UNAVAILABLE: 'AI service is temporarily unavailable. Please try again later.',
    INVALID_REQUEST: 'Invalid request format. Please check your input and try again.',
    CONTENT_FILTERED: 'Content was filtered for safety reasons. Please rephrase your question.',
    NETWORK_ERROR: 'Network connection error. Please check your connection and try again.',
    QUOTA_EXCEEDED: 'Daily quota exceeded. Please upgrade your plan or try again tomorrow.',
    TIMEOUT: 'Request timed out. Please try again with a shorter query.',
    GENERIC_ERROR: 'An unexpected error occurred. Please try again later.'
  },
  
  // Fallback responses
  FALLBACK_RESPONSES: {
    SYMPTOM_ANALYSIS: 'I\'m unable to analyze your symptoms right now. Please consult with a healthcare provider for proper medical evaluation.',
    MEDICATION_GUIDANCE: 'I cannot provide medication guidance at this time. Please consult with your pharmacist or healthcare provider.',
    EMERGENCY: 'I\'m unable to assess your emergency situation. If this is a medical emergency, please call 911 immediately.',
    GENERAL: 'I\'m experiencing technical difficulties. Please try again later or consult with a healthcare professional if urgent.'
  }
};

// Caching Configuration
const CACHE_CONFIG = {
  ENABLED: process.env.GEMINI_CACHE_ENABLED === 'true' || false,
  TTL: parseInt(process.env.GEMINI_CACHE_TTL) || 3600, // 1 hour
  MAX_SIZE: parseInt(process.env.GEMINI_CACHE_MAX_SIZE) || 1000,
  
  // Cache keys for different types of requests
  CACHE_KEYS: {
    GENERAL_HEALTH_INFO: 'health_info',
    MEDICATION_INFO: 'med_info',
    SYMPTOM_GUIDANCE: 'symptom_guide',
    LIFESTYLE_ADVICE: 'lifestyle_advice'
  },
  
  // Cacheable request types
  CACHEABLE_REQUESTS: [
    'general_health_info',
    'medication_information',
    'lifestyle_advice',
    'health_education'
  ],
  
  // Non-cacheable request types (personalized or time-sensitive)
  NON_CACHEABLE_REQUESTS: [
    'symptom_analysis',
    'emergency_assessment',
    'personal_consultation',
    'treatment_recommendation'
  ]
};

// Analytics and Monitoring Configuration
const ANALYTICS_CONFIG = {
  ENABLED: process.env.GEMINI_ANALYTICS_ENABLED === 'true' || true,
  
  // Metrics to track
  METRICS: {
    REQUEST_COUNT: true,
    RESPONSE_TIME: true,
    ERROR_RATE: true,
    USER_SATISFACTION: true,
    TOKEN_USAGE: true,
    CACHE_HIT_RATE: true,
    SAFETY_FILTER_RATE: true
  },
  
  // Performance thresholds
  PERFORMANCE_THRESHOLDS: {
    MAX_RESPONSE_TIME: 10000, // 10 seconds
    MAX_ERROR_RATE: 0.05, // 5%
    MIN_CACHE_HIT_RATE: 0.30, // 30%
    MIN_USER_SATISFACTION: 4.0 // out of 5
  },
  
  // Alerting configuration
  ALERTS: {
    HIGH_ERROR_RATE: {
      threshold: 0.10,
      window: 300000, // 5 minutes
      action: 'email_admin'
    },
    SLOW_RESPONSE: {
      threshold: 15000, // 15 seconds
      window: 60000, // 1 minute
      action: 'slack_notification'
    },
    QUOTA_WARNING: {
      threshold: 0.80, // 80% of quota
      action: 'email_admin'
    }
  }
};

// Gemini Client Class
class GeminiClient {
  constructor(config = {}) {
    this.config = { ...GEMINI_CONFIG, ...config };
    this.genAI = new GoogleGenerativeAI(this.config.API_KEY);
    this.requestCount = 0;
    this.cache = new Map();
    this.rateLimiters = this.initRateLimiters();
  }

  /**
   * Initialize rate limiters for different tiers
   */
  initRateLimiters() {
    const limiters = {};
    Object.keys(GEMINI_RATE_LIMITS.USER_LIMITS).forEach(tier => {
      const limits = GEMINI_RATE_LIMITS.USER_LIMITS[tier];
      limiters[tier] = rateLimit({
        windowMs: 60 * 1000, // 1 minute
        max: limits.requests_per_minute,
        message: ERROR_CONFIG.ERROR_MESSAGES.RATE_LIMIT_EXCEEDED,
        standardHeaders: true,
        legacyHeaders: false
      });
    });
    return limiters;
  }

  /**
   * Get appropriate model based on request type
   */
  getModel(requestType = 'general', includeVision = false) {
    let modelKey = this.config.DEFAULT_MODEL;
    
    if (includeVision) {
      modelKey = 'GEMINI_PRO_VISION';
    } else if (requestType === 'quick' || requestType === 'emergency') {
      modelKey = 'GEMINI_FLASH';
    } else if (requestType === 'complex' || requestType === 'analysis') {
      modelKey = 'GEMINI_PRO';
    }
    
    const modelConfig = this.config.MODELS[modelKey];
    return this.genAI.getGenerativeModel({ 
      model: modelConfig.name,
      safetySettings: SAFETY_SETTINGS,
      generationConfig: {
        temperature: modelConfig.temperature,
        topP: modelConfig.topP,
        topK: modelConfig.topK,
        maxOutputTokens: modelConfig.maxTokens
      }
    });
  }

  /**
   * Generate medical consultation response
   */
  async generateMedicalResponse(prompt, context = {}) {
    try {
      const {
        requestType = 'general',
        userId = null,
        userTier = 'FREE_TIER',
        includeVision = false,
        conversationHistory = [],
        patientContext = {},
        responseLength = 'STANDARD_RESPONSE'
      } = context;

      // Check rate limits
      if (userId && !this.checkRateLimit(userId, userTier)) {
        throw new Error('RATE_LIMIT_EXCEEDED');
      }

      // Check cache if enabled
      const cacheKey = this.generateCacheKey(prompt, context);
      if (CACHE_CONFIG.ENABLED && this.isCacheable(requestType)) {
        const cachedResponse = this.cache.get(cacheKey);
        if (cachedResponse && Date.now() - cachedResponse.timestamp < CACHE_CONFIG.TTL * 1000) {
          return cachedResponse.data;
        }
      }

      // Get appropriate model
      const model = this.getModel(requestType, includeVision);

      // Build context-aware prompt
      const fullPrompt = this.buildMedicalPrompt(prompt, {
        requestType,
        conversationHistory,
        patientContext,
        responseLength
      });

      // Generate response
      const startTime = Date.now();
      const result = await this.generateWithRetry(model, fullPrompt);
      const responseTime = Date.now() - startTime;

      // Process and validate response
      const processedResponse = this.processResponse(result, requestType, responseTime);

      // Cache response if appropriate
      if (CACHE_CONFIG.ENABLED && this.isCacheable(requestType)) {
        this.cacheResponse(cacheKey, processedResponse);
      }

      // Update analytics
      this.updateAnalytics(requestType, responseTime, true, userId);

      return processedResponse;

    } catch (error) {
      console.error('Gemini API Error:', error);
      
      // Update error analytics
      this.updateAnalytics(context.requestType, 0, false, context.userId, error.message);
      
      // Return appropriate fallback response
      return this.handleError(error, context.requestType);
    }
  }

  /**
   * Generate response with retry logic
   */
  async generateWithRetry(model, prompt, retries = 0) {
    try {
      const result = await Promise.race([
        model.generateContent(prompt),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('TIMEOUT')), this.config.TIMEOUT)
        )
      ]);
      
      return result;
    } catch (error) {
      if (retries < this.config.MAX_RETRIES && 
          ERROR_CONFIG.RETRY_ON_ERRORS.includes(error.message)) {
        
        await new Promise(resolve => 
          setTimeout(resolve, this.config.RETRY_DELAY * Math.pow(2, retries))
        );
        
        return this.generateWithRetry(model, prompt, retries + 1);
      }
      
      throw error;
    }
  }

  /**
   * Build context-aware medical prompt
   */
  buildMedicalPrompt(userPrompt, context) {
    const {
      requestType = 'general',
      conversationHistory = [],
      patientContext = {},
      responseLength = 'STANDARD_RESPONSE'
    } = context;

    let systemPrompt = MEDICAL_PROMPTS.SYMPTOM_ANALYSIS.content;
    
    // Select appropriate system prompt based on request type
    switch (requestType) {
      case 'medication':
        systemPrompt = MEDICAL_PROMPTS.MEDICATION_GUIDANCE.content;
        break;
      case 'lifestyle':
        systemPrompt = MEDICAL_PROMPTS.LIFESTYLE_COUNSELING.content;
        break;
      case 'mental_health':
        systemPrompt = MEDICAL_PROMPTS.MENTAL_HEALTH_SUPPORT.content;
        break;
      case 'emergency':
        systemPrompt = MEDICAL_PROMPTS.EMERGENCY_ASSESSMENT.content;
        break;
    }

    // Add patient context if available
    let contextString = '';
    if (Object.keys(patientContext).length > 0) {
      contextString = `\n\nPatient Context:\n`;
      if (patientContext.age) contextString += `Age: ${patientContext.age}\n`;
      if (patientContext.gender) contextString += `Gender: ${patientContext.gender}\n`;
      if (patientContext.medicalHistory) contextString += `Medical History: ${patientContext.medicalHistory.join(', ')}\n`;
      if (patientContext.allergies) contextString += `Allergies: ${patientContext.allergies.join(', ')}\n`;
      if (patientContext.currentMedications) contextString += `Current Medications: ${patientContext.currentMedications.join(', ')}\n`;
    }

    // Add conversation history
    let historyString = '';
    if (conversationHistory.length > 0) {
      historyString = '\n\nConversation History:\n';
      conversationHistory.slice(-10).forEach((msg, index) => {
        historyString += `${msg.role}: ${msg.content}\n`;
      });
    }

    // Set response length guidance
    const tokenLimit = HEALTHCARE_GENERATION_CONFIG.TOKEN_LIMITS[responseLength] || 500;
    const lengthGuidance = `\n\nResponse Length: Provide a comprehensive response within approximately ${tokenLimit} tokens.`;

    // Build full prompt
    const fullPrompt = systemPrompt + contextString + historyString + lengthGuidance + '\n\nUser Query: ' + userPrompt;

    return fullPrompt;
  }

  /**
   * Process and validate AI response
   */
  processResponse(result, requestType, responseTime) {
    const response = result.response;
    const text = response.text();

    // Add medical disclaimers if required
    let processedText = text;
    if (HEALTHCARE_GENERATION_CONFIG.CONTENT_FILTERS.MEDICAL_DISCLAIMERS) {
      processedText = this.addMedicalDisclaimers(processedText, requestType);
    }

    // Structure response
    const processedResponse = {
      content: processedText,
      requestType: requestType,
      responseTime: responseTime,
      timestamp: new Date().toISOString(),
      confidence: this.extractConfidence(text),
      safetyRatings: response.candidates?.[0]?.safetyRatings || [],
      finishReason: response.candidates?.[0]?.finishReason || 'STOP',
      tokenCount: this.estimateTokens(text),
      disclaimers: this.getApplicableDisclaimers(requestType)
    };

    return processedResponse;
  }

  /**
   * Add appropriate medical disclaimers
   */
  addMedicalDisclaimers(text, requestType) {
    const disclaimers = {
      general: '\n\n⚠️ **Medical Disclaimer**: This information is for educational purposes only and should not replace professional medical advice. Always consult with a qualified healthcare provider for medical concerns.',
      emergency: '\n\n🚨 **Emergency Notice**: If this is a medical emergency, call 911 or your local emergency services immediately. Do not rely on AI for emergency medical decisions.',
      medication: '\n\n💊 **Medication Warning**: Medication information provided is general in nature. Always consult with your pharmacist or healthcare provider before starting, stopping, or changing any medications.',
      mental_health: '\n\n🧠 **Mental Health Support**: If you\'re experiencing a mental health crisis or suicidal thoughts, please contact a crisis hotline: 988 Suicide & Crisis Lifeline (US) or your local emergency services.'
    };

    const disclaimer = disclaimers[requestType] || disclaimers.general;
    return text + disclaimer;
  }

  /**
   * Extract confidence level from response
   */
  extractConfidence(text) {
    // Simple confidence extraction based on language patterns
    const confidencePatterns = {
      high: /\b(definitely|certainly|clearly|obviously|undoubtedly)\b/gi,
      medium: /\b(likely|probably|appears|seems|suggests)\b/gi,
      low: /\b(possibly|might|could|may|uncertain|unclear)\b/gi
    };

    let confidence = 0.5; // Default medium confidence

    if (confidencePatterns.high.test(text)) {
      confidence = 0.8;
    } else if (confidencePatterns.medium.test(text)) {
      confidence = 0.6;
    } else if (confidencePatterns.low.test(text)) {
      confidence = 0.3;
    }

    return confidence;
  }

  /**
   * Estimate token count (rough approximation)
   */
  estimateTokens(text) {
    // Rough estimation: 1 token ≈ 0.75 words
    const wordCount = text.split(/\s+/).length;
    return Math.ceil(wordCount / 0.75);
  }

  /**
   * Get applicable disclaimers for request type
   */
  getApplicableDisclaimers(requestType) {
    const baseDisclaimers = [
      'This AI assistant provides informational content only',
      'Not a substitute for professional medical advice',
      'Consult healthcare providers for medical decisions'
    ];

    const typeSpecificDisclaimers = {
      emergency: ['Call 911 for medical emergencies'],
      medication: ['Consult pharmacist before medication changes'],
      mental_health: ['Contact crisis hotline for mental health emergencies'],
      lifestyle: ['Individual results may vary']
    };

    return [
      ...baseDisclaimers,
      ...(typeSpecificDisclaimers[requestType] || [])
    ];
  }

  /**
   * Handle errors and return appropriate fallback
   */
  handleError(error, requestType = 'general') {
    const errorType = this.categorizeError(error);
    const errorMessage = ERROR_CONFIG.ERROR_MESSAGES[errorType] || ERROR_CONFIG.ERROR_MESSAGES.GENERIC_ERROR;
    const fallbackResponse = ERROR_CONFIG.FALLBACK_RESPONSES[requestType.toUpperCase()] || ERROR_CONFIG.FALLBACK_RESPONSES.GENERAL;

    return {
      content: fallbackResponse,
      error: true,
      errorType: errorType,
      errorMessage: errorMessage,
      requestType: requestType,
      timestamp: new Date().toISOString(),
      disclaimers: this.getApplicableDisclaimers(requestType)
    };
  }

  /**
   * Categorize error types
   */
  categorizeError(error) {
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('rate limit') || errorMessage.includes('quota')) {
      return 'RATE_LIMIT_EXCEEDED';
    }
    if (errorMessage.includes('timeout')) {
      return 'TIMEOUT';
    }
    if (errorMessage.includes('network') || errorMessage.includes('connection')) {
      return 'NETWORK_ERROR';
    }
    if (errorMessage.includes('safety') || errorMessage.includes('filter')) {
      return 'CONTENT_FILTERED';
    }
    if (errorMessage.includes('unavailable') || errorMessage.includes('service')) {
      return 'SERVICE_UNAVAILABLE';
    }
    
    return 'GENERIC_ERROR';
  }

  /**
   * Check rate limits for user
   */
  checkRateLimit(userId, userTier) {
    // Implementation would check against rate limiting store (Redis, etc.)
    // For now, return true (implement with actual rate limiting logic)
    return true;
  }

  /**
   * Generate cache key for request
   */
  generateCacheKey(prompt, context) {
    const keyComponents = [
      prompt.substring(0, 100), // First 100 chars of prompt
      context.requestType || 'general',
      JSON.stringify(context.patientContext || {})
    ];
    
    const crypto = require('crypto');
    return crypto.createHash('md5').update(keyComponents.join('|')).digest('hex');
  }

  /**
   * Check if request type is cacheable
   */
  isCacheable(requestType) {
    return CACHE_CONFIG.CACHEABLE_REQUESTS.includes(requestType);
  }

  /**
   * Cache response
   */
  cacheResponse(key, response) {
    if (this.cache.size >= CACHE_CONFIG.MAX_SIZE) {
      // Remove oldest entry
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    
    this.cache.set(key, {
      data: response,
      timestamp: Date.now()
    });
  }

  /**
   * Update analytics metrics
   */
  updateAnalytics(requestType, responseTime, success, userId, errorMessage = null) {
    if (!ANALYTICS_CONFIG.ENABLED) return;

    // Implementation would update analytics store
    // This is a placeholder for actual analytics implementation
    const analyticsData = {
      timestamp: new Date(),
      requestType,
      responseTime,
      success,
      userId,
      errorMessage
    };

    // Log analytics data (replace with actual analytics service)
    console.log('Analytics:', analyticsData);
  }

  /**
   * Get health check status
   */
  async healthCheck() {
    try {
      const model = this.getModel('quick');
      const testPrompt = 'Respond with "OK" if you are functioning properly.';
      
      const startTime = Date.now();
      const result = await this.generateWithRetry(model, testPrompt);
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'healthy',
        responseTime,
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      };
    }
  }
}

// Utility Functions
const GeminiUtils = {
  /**
   * Validate Gemini configuration
   */
  validateConfig: () => {
    const requiredVars = ['GEMINI_API_KEY'];
    const missing = requiredVars.filter(varName => !process.env[varName]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
    
    return true;
  },

  /**
   * Format medical prompt for better results
   */
  formatMedicalPrompt: (symptoms, patientInfo = {}) => {
    let prompt = `Patient presenting with the following symptoms: ${symptoms.join(', ')}.\n\n`;
    
    if (patientInfo.age) prompt += `Age: ${patientInfo.age}\n`;
    if (patientInfo.gender) prompt += `Gender: ${patientInfo.gender}\n`;
    if (patientInfo.medicalHistory?.length) prompt += `Medical History: ${patientInfo.medicalHistory.join(', ')}\n`;
    if (patientInfo.currentMedications?.length) prompt += `Current Medications: ${patientInfo.currentMedications.join(', ')}\n`;
    
    prompt += '\nPlease provide:\n1. Possible differential diagnoses\n2. Recommended next steps\n3. Warning signs to watch for\n4. When to seek immediate medical attention';
    
    return prompt;
  },

  /**
   * Parse structured medical response
   */
  parseMedicalResponse: (response) => {
    const sections = {
      diagnoses: [],
      nextSteps: [],
      warningSigns: [],
      emergencyIndicators: []
    };
    
    // Simple parsing logic (can be enhanced with NLP)
    const lines = response.split('\n');
    let currentSection = null;
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.toLowerCase().includes('diagnoses') || trimmed.toLowerCase().includes('differential')) {
        currentSection = 'diagnoses';
      } else if (trimmed.toLowerCase().includes('next steps') || trimmed.toLowerCase().includes('recommendations')) {
        currentSection = 'nextSteps';
      } else if (trimmed.toLowerCase().includes('warning') || trimmed.toLowerCase().includes('watch for')) {
        currentSection = 'warningSigns';
      } else if (trimmed.toLowerCase().includes('emergency') || trimmed.toLowerCase().includes('immediate')) {
        currentSection = 'emergencyIndicators';
      } else if (currentSection && trimmed.startsWith('-') || trimmed.match(/^\d+\./)) {
        sections[currentSection].push(trimmed.replace(/^[-\d.]\s*/, ''));
      }
    });
    
    return sections;
  }
};

module.exports = {
  GEMINI_CONFIG,
  SAFETY_SETTINGS,
  MEDICAL_PROMPTS,
  HEALTHCARE_GENERATION_CONFIG,
  GEMINI_RATE_LIMITS,
  ERROR_CONFIG,
  CACHE_CONFIG,
  ANALYTICS_CONFIG,
  GeminiClient,
  GeminiUtils
};
