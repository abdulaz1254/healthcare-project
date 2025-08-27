const { GoogleGenerativeAI } = require("@google/generative-ai");
const TreatmentOutcome = require('../models/TreatmentOutcome');
const MedicalKnowledge = require('../models/MedicalKnowledge');
const DrugInteraction = require('../models/DrugInteraction');
const ConsultationLog = require('../models/ConsultationLog');
const logger = require('../utils/logger');

class GeminiDoctorAI {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ 
      model: "gemini-pro",
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      }
    });
    this.conversationHistory = new Map(); // Store conversation context
    this.medicalKnowledgeBase = new Map(); // Cache medical knowledge
  }

  // Initialize the AI model and load medical knowledge
  async initializeModel() {
    try {
      logger.info('Initializing Gemini AI model...');
      
      // Load medical knowledge base into memory for faster access
      await this.loadMedicalKnowledgeBase();
      
      // Test the model with a simple query
      const testResult = await this.model.generateContent("Hello, test message for medical AI");
      
      if (testResult.response) {
        logger.info('Gemini AI model initialized successfully');
        return true;
      } else {
        throw new Error('Failed to get response from Gemini AI');
      }
    } catch (error) {
      logger.error('Failed to initialize Gemini AI:', error);
      throw error;
    }
  }

  // Load medical knowledge base into memory
  async loadMedicalKnowledgeBase() {
    try {
      const medicalKnowledge = await MedicalKnowledge.find({}).lean();
      const drugInteractions = await DrugInteraction.find({}).lean();
      
      // Index medical knowledge by condition
      medicalKnowledge.forEach(knowledge => {
        this.medicalKnowledgeBase.set(knowledge.condition.toLowerCase(), knowledge);
      });
      
      // Index drug interactions
      drugInteractions.forEach(interaction => {
        const key = `${interaction.drug1.toLowerCase()}_${interaction.drug2.toLowerCase()}`;
        this.medicalKnowledgeBase.set(key, interaction);
      });
      
      logger.info(`Loaded ${medicalKnowledge.length} medical conditions and ${drugInteractions.length} drug interactions`);
    } catch (error) {
      logger.error('Error loading medical knowledge base:', error);
    }
  }

  // Main consultation method
  async consultWithAI(userId, patientData, symptoms, vitalSigns, conversationId = null) {
    try {
      logger.info(`Starting AI consultation for user ${userId}`);
      
      // Get or create conversation history
      const history = conversationId ? this.conversationHistory.get(conversationId) : [];
      
      // Build comprehensive medical context
      const medicalContext = await this.buildMedicalContext(patientData, symptoms, vitalSigns);
      
      // Create specialized medical prompt
      const prompt = this.createDoctorPrompt(medicalContext, history, patientData);
      
      // Get AI response
      const result = await this.model.generateContent(prompt);
      const aiResponse = result.response.text();

      // Parse and structure the response
      const structuredResponse = await this.parseAndValidateResponse(aiResponse, patientData);

      // Save conversation history
      if (conversationId) {
        history.push({
          user_input: { symptoms, vitalSigns },
          ai_response: structuredResponse,
          timestamp: new Date()
        });
        this.conversationHistory.set(conversationId, history);
      }

      // Log consultation for training and audit
      await this.logConsultation(userId, medicalContext, structuredResponse, conversationId);

      // Check for critical conditions requiring immediate attention
      const criticalAlerts = await this.checkCriticalConditions(structuredResponse, vitalSigns);
      
      if (criticalAlerts.length > 0) {
        structuredResponse.critical_alerts = criticalAlerts;
        structuredResponse.requires_immediate_attention = true;
      }

      logger.info(`AI consultation completed for user ${userId}`);
      return structuredResponse;

    } catch (error) {
      logger.error('Error in AI consultation:', error);
      return this.getFallbackResponse(symptoms, vitalSigns);
    }
  }
  // Build comprehensive medical context (continued)
  async buildMedicalContext(patientData, symptoms, vitalSigns) {
    try {
      // Extract relevant medical conditions from symptoms
      const relevantConditions = await this.extractRelevantConditions(symptoms);
      
      // Get similar successful cases
      const similarCases = await this.findSimilarCases(vitalSigns, symptoms, patientData);
      
      // Get relevant medical knowledge
      const relevantKnowledge = await this.getRelevantMedicalKnowledge(symptoms, relevantConditions);
      
      // Get clinical guidelines
      const guidelines = await this.getClinicalGuidelines(symptoms, relevantConditions);
      
      // Check for drug interactions with current medications
      const drugInteractions = await this.checkCurrentMedicationInteractions(patientData.currentMedications);

      return {
        patient_profile: {
          age: patientData.age,
          gender: patientData.gender,
          medical_history: patientData.medicalHistory || [],
          current_medications: patientData.currentMedications || [],
          allergies: patientData.allergies || [],
          risk_factors: patientData.getRiskFactors ? patientData.getRiskFactors() : []
        },
        current_presentation: {
          chief_complaint: symptoms,
          vital_signs: this.formatVitalSigns(vitalSigns),
          symptom_analysis: await this.analyzeSymptoms(symptoms),
          duration_severity: this.assessSymptomSeverity(symptoms, vitalSigns)
        },
        similar_cases: similarCases,
        medical_knowledge: relevantKnowledge,
        clinical_guidelines: guidelines,
        drug_interactions: drugInteractions,
        risk_assessment: await this.calculateInitialRiskScore(patientData, vitalSigns)
      };
    } catch (error) {
      logger.error('Error building medical context:', error);
      return this.getBasicMedicalContext(patientData, symptoms, vitalSigns);
    }
  }

  // Create specialized medical prompt for Gemini
  createDoctorPrompt(medicalContext, conversationHistory, patientData) {
    const historyText = conversationHistory.length > 0 
      ? `\nPREVIOUS CONSULTATION HISTORY:\n${conversationHistory.map((h, index) => 
          `Session ${index + 1}:\nPatient Input: ${JSON.stringify(h.user_input)}\nDoctor Assessment: ${h.ai_response.summary || 'No summary available'}`
        ).join('\n\n')}\n`
      : '';

    return `You are Dr. AI, an experienced medical doctor with 20+ years of clinical experience. You are conducting a thorough medical consultation. Please analyze this patient case with the precision and care of a board-certified physician.

CRITICAL INSTRUCTIONS:
- Base all recommendations on current medical evidence and guidelines
- Consider patient safety as the highest priority  
- Identify red flags requiring immediate medical attention
- Provide clear, empathetic communication
- Include confidence levels for your assessments
- Consider differential diagnoses systematically

${historyText}

PATIENT DEMOGRAPHICS & HISTORY:
- Age: ${medicalContext.patient_profile.age} years
- Gender: ${medicalContext.patient_profile.gender}
- Medical History: ${JSON.stringify(medicalContext.patient_profile.medical_history)}
- Current Medications: ${JSON.stringify(medicalContext.patient_profile.current_medications)}
- Known Allergies: ${JSON.stringify(medicalContext.patient_profile.allergies)}
- Risk Factors: ${medicalContext.patient_profile.risk_factors.join(', ')}

CURRENT PRESENTATION:
- Chief Complaint: "${medicalContext.current_presentation.chief_complaint}"
- Vital Signs:
  * Blood Pressure: ${medicalContext.current_presentation.vital_signs.bloodPressure}
  * Heart Rate: ${medicalContext.current_presentation.vital_signs.heartRate} bpm
  * Weight: ${medicalContext.current_presentation.vital_signs.weight} kg
  * Blood Sugar: ${medicalContext.current_presentation.vital_signs.bloodSugar} mg/dL
  * Temperature: ${medicalContext.current_presentation.vital_signs.temperature}°F
- Symptom Analysis: ${medicalContext.current_presentation.symptom_analysis}
- Severity Assessment: ${medicalContext.current_presentation.duration_severity}

RELEVANT MEDICAL KNOWLEDGE:
${medicalContext.medical_knowledge.map(k => `• ${k.condition}: ${k.summary || k.description}`).join('\n')}

SIMILAR SUCCESSFUL CASES (Evidence-Based):
${medicalContext.similar_cases.map(c => 
  `• Case: ${c.demographics}, Presentation: ${c.symptoms.join(', ')}, Treatment: ${c.treatment}, Success Rate: ${c.effectiveness}%`
).join('\n')}

CLINICAL GUIDELINES:
${medicalContext.clinical_guidelines.map(g => `• ${g.source}: ${g.recommendation}`).join('\n')}

DRUG INTERACTION ALERTS:
${medicalContext.drug_interactions.length > 0 ? 
  medicalContext.drug_interactions.map(di => `⚠️ ${di.description} (${di.severity} severity)`).join('\n') : 
  'No significant drug interactions identified'}

RISK ASSESSMENT SCORE: ${medicalContext.risk_assessment.score}/100 (${medicalContext.risk_assessment.level})

Please provide your medical assessment in the following structured JSON format:

{
  "consultation_summary": {
    "primary_assessment": "your main clinical impression",
    "confidence_level": 85,
    "urgency_level": "low|moderate|high|critical"
  },
  "differential_diagnosis": [
    {
      "condition": "most likely diagnosis",
      "probability": 70,
      "supporting_evidence": ["evidence point 1", "evidence point 2"],
      "tests_to_confirm": ["recommended tests"]
    }
  ],
  "treatment_recommendations": {
    "immediate_actions": [
      {
        "action": "specific action to take",
        "priority": "high|medium|low",
        "rationale": "clinical reasoning"
      }
    ],
    "medications": [
      {
        "name": "medication name",
        "generic_name": "generic if different",
        "dosage": "specific dosage",
        "frequency": "how often",
        "duration": "treatment length", 
        "purpose": "why prescribed",
        "administration_notes": "special instructions",
        "monitoring_required": "what to monitor",
        "contraindications_checked": true,
        "cost_consideration": "approximate cost range"
      }
    ],
    "non_pharmacological": [
      {
        "intervention": "lifestyle modification",
        "instructions": "detailed how-to",
        "expected_benefit": "what improvement to expect",
        "timeline": "when to see results"
      }
    ]
  },
  "monitoring_plan": {
    "vital_signs": ["what to monitor and how often"],
    "symptoms_to_watch": ["warning signs to look for"],
    "follow_up_timeline": "when to check in again",
    "emergency_indicators": ["when to seek immediate help"]
  },
  "patient_education": {
    "condition_explanation": "simple explanation of what's happening",
    "treatment_rationale": "why this treatment approach",
    "prognosis": "what to expect with treatment",
    "prevention_tips": ["how to prevent recurrence"]
  },
  "red_flags": [
    {
      "symptom": "concerning symptom",
      "significance": "why it's concerning", 
      "action_required": "what to do if it occurs"
    }
  ],
  "quality_metrics": {
    "evidence_strength": "strong|moderate|limited",
    "guideline_adherence": "follows current clinical guidelines",
    "personalization_score": 85,
    "safety_checks_completed": ["allergy check", "drug interaction check", "contraindication check"]
  }
}

IMPORTANT: Ensure all medication recommendations are appropriate for the patient's age, medical history, and current medications. Flag any concerns about drug interactions or contraindications clearly.`;
  }

  // Parse and validate AI response
  async parseAndValidateResponse(aiResponse, patientData) {
    try {
      // Extract JSON from the response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsedResponse = JSON.parse(jsonMatch[0]);
        
        // Validate the response structure
        const validatedResponse = await this.validateMedicalResponse(parsedResponse, patientData);
        
        // Enhance with additional safety checks
        const enhancedResponse = await this.enhanceResponseWithSafetyChecks(validatedResponse, patientData);
        
        return enhancedResponse;
      } else {
        throw new Error('No valid JSON found in AI response');
      }
    } catch (error) {
      logger.error('Error parsing AI response:', error);
      // Create structured fallback response
      return this.createStructuredFallback(aiResponse, patientData);
    }
  }

  // Validate medical response
  async validateMedicalResponse(response, patientData) {
    const validatedResponse = { ...response };

    // Validate medication recommendations
    if (response.treatment_recommendations?.medications) {
      validatedResponse.treatment_recommendations.medications = await Promise.all(
        response.treatment_recommendations.medications.map(async (med) => {
          const validatedMed = { ...med };
          
          // Check drug interactions
          const interactions = await this.checkDrugInteractions(med.name, patientData.currentMedications || []);
          if (interactions.length > 0) {
            validatedMed.interaction_warnings = interactions;
            validatedMed.requires_doctor_approval = true;
          }
          
          // Check allergies
          const allergyCheck = this.checkAllergies(med.name, patientData.allergies || []);
          if (allergyCheck.hasAllergy) {
            validatedMed.allergy_warning = allergyCheck;
            validatedMed.contraindicated = true;
          }
          
          // Validate dosage for age/weight
          const dosageValidation = this.validateDosage(med, patientData);
          if (!dosageValidation.isValid) {
            validatedMed.dosage_warning = dosageValidation.warning;
          }
          
          return validatedMed;
        })
      );
    }

    // Add confidence scoring
    validatedResponse.confidence_metrics = {
      overall_confidence: this.calculateOverallConfidence(response),
      recommendation_strength: this.assessRecommendationStrength(response),
      evidence_quality: this.assessEvidenceQuality(response)
    };

    return validatedResponse;
  }

  // Check for critical conditions
  async checkCriticalConditions(response, vitalSigns) {
    const criticalAlerts = [];

    // Blood pressure checks
    if (vitalSigns.bloodPressure) {
      const { systolic, diastolic } = vitalSigns.bloodPressure;
      if (systolic >= 180 || diastolic >= 110) {
        criticalAlerts.push({
          type: 'hypertensive_crisis',
          message: 'Blood pressure indicates potential hypertensive crisis',
          action: 'Seek immediate emergency medical care',
          severity: 'critical'
        });
      }
    }

    // Heart rate checks
    if (vitalSigns.additionalMetrics?.heartRate) {
      const hr = vitalSigns.additionalMetrics.heartRate;
      if (hr > 150 || hr < 40) {
        criticalAlerts.push({
          type: 'cardiac_arrhythmia',
          message: 'Heart rate outside normal parameters',
          action: 'Monitor closely and consider emergency care if symptoms worsen',
          severity: 'high'
        });
      }
    }

    // Blood sugar checks
    if (vitalSigns.additionalMetrics?.bloodSugar) {
      const bs = vitalSigns.additionalMetrics.bloodSugar;
      if (bs > 400 || bs < 50) {
        criticalAlerts.push({
          type: 'glucose_emergency',
          message: 'Blood sugar at dangerous levels',
          action: 'Seek immediate medical attention',
          severity: 'critical'
        });
      }
    }

    // Check for emergency symptoms in AI response
    const emergencyKeywords = ['chest pain', 'difficulty breathing', 'severe headache', 'confusion', 'loss of consciousness'];
    const responseText = JSON.stringify(response).toLowerCase();
    
    emergencyKeywords.forEach(keyword => {
      if (responseText.includes(keyword)) {
        criticalAlerts.push({
          type: 'symptom_emergency',
          message: `Presence of ${keyword} requires immediate evaluation`,
          action: 'Consider emergency medical evaluation',
          severity: 'high'
        });
      }
    });

    return criticalAlerts;
  }

  // Follow-up consultation
  async followUpConsultation(conversationId, followUpData) {
    try {
      const history = this.conversationHistory.get(conversationId) || [];
      
      if (history.length === 0) {
        throw new Error('No previous consultation found for this conversation');
      }

      const lastConsultation = history[history.length - 1];
      
      const followUpPrompt = `
FOLLOW-UP CONSULTATION

PREVIOUS CONSULTATION SUMMARY:
${JSON.stringify(lastConsultation.ai_response.consultation_summary)}

PREVIOUS TREATMENT PLAN:
${JSON.stringify(lastConsultation.ai_response.treatment_recommendations)}

PATIENT UPDATE:
- Time since last consultation: ${followUpData.daysSinceLastConsult} days
- Current symptoms: ${followUpData.currentSymptoms}
- Treatment adherence: ${followUpData.treatmentAdherence}
- New concerns: ${followUpData.newConcerns}
- Medication side effects: ${followUpData.sideEffects || 'None reported'}
- Improvement level: ${followUpData.improvementLevel}/10

Please assess:
1. Treatment effectiveness
2. Need for medication adjustments
3. New symptoms or complications
4. Adherence to treatment plan
5. Next steps in care

Provide response in the same structured JSON format, focusing on treatment modifications and progress assessment.
      `;

      const result = await this.model.generateContent(followUpPrompt);
      const response = await this.parseAndValidateResponse(result.response.text(), followUpData.patientData);
      
      // Add follow-up specific fields
      response.follow_up_assessment = {
        treatment_effectiveness: this.assessTreatmentEffectiveness(followUpData),
        compliance_score: this.calculateComplianceScore(followUpData),
        symptom_progression: this.analyzeSymptomProgression(followUpData, lastConsultation),
        next_steps: response.treatment_recommendations
      };

      // Update conversation history
      history.push({
        type: 'follow_up',
        user_input: followUpData,
        ai_response: response,
        timestamp: new Date()
      });
      this.conversationHistory.set(conversationId, history);

      return response;
    } catch (error) {
      logger.error('Error in follow-up consultation:', error);
      throw error;
    }
  }

  // Drug interaction checking
  async checkDrugInteractions(newMedication, currentMedications) {
    const interactions = [];
    
    for (const currentMed of currentMedications) {
      const interactionKey1 = `${newMedication.toLowerCase()}_${currentMed.name.toLowerCase()}`;
      const interactionKey2 = `${currentMed.name.toLowerCase()}_${newMedication.toLowerCase()}`;
      
      let interaction = this.medicalKnowledgeBase.get(interactionKey1) || 
                       this.medicalKnowledgeBase.get(interactionKey2);
      
      if (!interaction) {
        // Check database if not in cache
        interaction = await DrugInteraction.findOne({
          $or: [
            { drug1: newMedication, drug2: currentMed.name },
            { drug1: currentMed.name, drug2: newMedication }
          ]
        });
      }
      
      if (interaction) {
        interactions.push({
          medication: currentMed.name,
          interaction_type: interaction.mechanism || 'Unknown mechanism',
          severity: interaction.severity,
          description: interaction.description,
          clinical_significance: interaction.clinicalEvidence?.evidenceLevel || 'Unknown',
          recommendation: interaction.recommendation || 'Monitor closely',
          management: interaction.management
        });
      }
    }

    return interactions;
  }

  // Check allergies
  checkAllergies(medication, allergies) {
    const medicationLower = medication.toLowerCase();
    
    for (const allergy of allergies) {
      if (allergy.allergen.toLowerCase().includes(medicationLower) || 
          medicationLower.includes(allergy.allergen.toLowerCase())) {
        return {
          hasAllergy: true,
          allergen: allergy.allergen,
          severity: allergy.severity,
          reaction: allergy.reaction,
          recommendation: 'DO NOT PRESCRIBE - Known allergy'
        };
      }
    }
    
    return { hasAllergy: false };
  }

  // Validate medication dosage
  validateDosage(medication, patientData) {
    // Basic dosage validation based on age and weight
    const age = patientData.age;
    const weight = patientData.weight || 70; // Default weight if not provided
    
    // This would typically check against a comprehensive drug database
    // For now, implementing basic safety checks
    
    if (age > 65) {
      return {
        isValid: true,
        warning: 'Elderly patient - consider reduced dosage and increased monitoring',
        adjustment: 'Start with lower dose and titrate carefully'
      };
    }
    
    if (age < 18) {
      return {
        isValid: false,
        warning: 'Pediatric dosing requires specialist consultation',
        adjustment: 'Refer to pediatric dosing guidelines'
      };
    }
    
    return { isValid: true };
  }

  // Calculate overall confidence in recommendation
  calculateOverallConfidence(response) {
    let confidence = 70; // Base confidence
    
    // Increase confidence based on evidence quality
    if (response.quality_metrics?.evidence_strength === 'strong') {
      confidence += 20;
    } else if (response.quality_metrics?.evidence_strength === 'moderate') {
      confidence += 10;
    }
    
    // Increase confidence if following established guidelines
    if (response.quality_metrics?.guideline_adherence) {
      confidence += 10;
    }
    
    // Decrease confidence for complex cases
    if (response.differential_diagnosis?.length > 3) {
      confidence -= 10;
    }
    
    return Math.min(Math.max(confidence, 0), 100);
  }

  // Get fallback response for errors
  getFallbackResponse(symptoms, vitalSigns) {
    return {
      consultation_summary: {
        primary_assessment: "Unable to complete AI analysis. Please consult with a healthcare provider.",
        confidence_level: 0,
        urgency_level: "moderate"
      },
      treatment_recommendations: {
        immediate_actions: [
          {
            action: "Schedule appointment with healthcare provider",
            priority: "high",
            rationale: "AI system temporarily unavailable"
          }
        ],
        medications: [],
        non_pharmacological: [
          {
            intervention: "Monitor symptoms closely",
            instructions: "Keep track of any changes in your condition",
            expected_benefit: "Early detection of changes",
            timeline: "Ongoing"
          }
        ]
      },
      patient_education: {
        condition_explanation: "An AI analysis could not be completed at this time.",
        treatment_rationale: "Professional medical evaluation is recommended",
        prognosis: "Dependent on professional medical assessment"
      },
      red_flags: [
        {
          symptom: "Severe or worsening symptoms",
          significance: "May indicate serious condition",
          action_required: "Seek immediate medical attention"
        }
      ],
      error_occurred: true,
      fallback_response: true
    };
  }

  // Create conversation ID
  createConversationId(userId) {
    return `${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Log consultation for audit and training
  async logConsultation(userId, medicalContext, aiResponse, conversationId = null) {
    try {
      const consultationLog = new ConsultationLog({
        userId,
        conversationId,
        medicalContext,
        aiResponse,
        source: 'gemini_ai',
        timestamp: new Date()
      });

      await consultationLog.save();
      logger.info(`Consultation logged for user ${userId}`);
    } catch (error) {
      logger.error('Error logging consultation:', error);
    }
  }

  // Extract relevant medical conditions from symptoms
  async extractRelevantConditions(symptoms) {
    const conditions = [];
    const symptomsLower = symptoms.toLowerCase();
    
    // Common symptom-condition mappings
    const conditionMappings = {
      'chest pain': ['coronary artery disease', 'angina', 'myocardial infarction'],
      'headache': ['hypertension', 'migraine', 'tension headache'],
      'dizziness': ['hypotension', 'inner ear disorder', 'dehydration'],
      'shortness of breath': ['asthma', 'heart failure', 'pulmonary embolism'],
      'fatigue': ['anemia', 'diabetes', 'thyroid disorder']
    };
    
    Object.entries(conditionMappings).forEach(([symptom, relatedConditions]) => {
      if (symptomsLower.includes(symptom)) {
        conditions.push(...relatedConditions);
      }
    });
    
    return [...new Set(conditions)]; // Remove duplicates
  }

  // Find similar successful cases
  async findSimilarCases(vitalSigns, symptoms, patientData) {
    try {
      const { systolic, diastolic } = vitalSigns.bloodPressure || {};
      
      const similarCases = await TreatmentOutcome.aggregate([
        {
          $lookup: {
            from: 'healthrecords',
            localField: 'healthRecordId',
            foreignField: '_id',
            as: 'healthRecord'
          }
        },
        {
          $match: {
            effectivenessScore: { $gte: 75 }, // Only successful treatments
            ...(systolic && {
              'healthRecord.bloodPressure.systolic': { 
                $gte: systolic - 20, 
                $lte: systolic + 20 
              }
            }),
            ...(diastolic && {
              'healthRecord.bloodPressure.diastolic': { 
                $gte: diastolic - 10, 
                $lte: diastolic + 10 
              }
            })
          }
        },
        {
          $lookup: {
            from: 'treatments',
            localField: 'treatmentId',
            foreignField: '_id',
            as: 'treatment'
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'patient'
          }
        },
        { $limit: 5 },
        {
          $project: {
            demographics: {
              $concat: [
                { $toString: { $subtract: [{ $year: new Date() }, { $year: { $arrayElemAt: ['$patient.dateOfBirth', 0] }}] }},
                'yo ',
                { $arrayElemAt: ['$patient.gender', 0] }
              ]
            },
            symptoms: { $arrayElemAt: ['$healthRecord.symptoms', 0] },
            treatment: { $arrayElemAt: ['$treatment.name', 0] },
            effectiveness: '$effectivenessScore',
            duration: { $arrayElemAt: ['$treatment.duration', 0] }
          }
        }
      ]);

      return similarCases;
    } catch (error) {
      logger.error('Error finding similar cases:', error);
      return [];
    }
  }

  // Get relevant medical knowledge
  async getRelevantMedicalKnowledge(symptoms, relevantConditions) {
    const knowledge = [];
    
    for (const condition of relevantConditions) {
      const conditionKnowledge = this.medicalKnowledgeBase.get(condition.toLowerCase());
      if (conditionKnowledge) {
        knowledge.push({
          condition: condition,
          summary: conditionKnowledge.symptoms?.join(', '),
          treatments: conditionKnowledge.treatments || [],
          description: conditionKnowledge.description
        });
      }
    }
    
    return knowledge;
  }

  // Get clinical guidelines
  async getClinicalGuidelines(symptoms, relevantConditions) {
    // This would typically query a clinical guidelines database
    // For now, returning common guidelines based on conditions
    const guidelines = [];
    
    relevantConditions.forEach(condition => {
      switch (condition.toLowerCase()) {
        case 'hypertension':
          guidelines.push({
            source: 'AHA/ACC 2017 Guidelines',
            recommendation: 'Target BP <130/80 mmHg for most adults',
            evidence_level: 'Grade A'
          });
          break;
        case 'diabetes':
          guidelines.push({
            source: 'ADA 2023 Standards',
            recommendation: 'Target HbA1c <7% for most adults',
            evidence_level: 'Grade A'
          });
          break;
        default:
          guidelines.push({
            source: 'Clinical best practices',
            recommendation: `Follow evidence-based treatment for ${condition}`,
            evidence_level: 'Grade B'
          });
      }
    });
    
    return guidelines;
  }

  // Check current medication interactions
  async checkCurrentMedicationInteractions(medications) {
    const interactions = [];
    
    if (!medications || medications.length < 2) return interactions;
    
    for (let i = 0; i < medications.length; i++) {
      for (let j = i + 1; j < medications.length; j++) {
        const med1 = medications[i];
        const med2 = medications[j];
        
        const interactionChecks = await this.checkDrugInteractions(med1.name, [med2]);
        interactions.push(...interactionChecks);
      }
    }
    
    return interactions;
  }

  // Format vital signs for display
  formatVitalSigns(vitalSigns) {
    const formatted = {};
    
    if (vitalSigns.bloodPressure) {
      formatted.bloodPressure = `${vitalSigns.bloodPressure.systolic}/${vitalSigns.bloodPressure.diastolic} mmHg`;
    }
    
    if (vitalSigns.additionalMetrics) {
      const metrics = vitalSigns.additionalMetrics;
      formatted.heartRate = metrics.heartRate || 'Not provided';
      formatted.weight = metrics.weight ? `${metrics.weight} kg` : 'Not provided';
      formatted.bloodSugar = metrics.bloodSugar ? `${metrics.bloodSugar} mg/dL` : 'Not provided';
      formatted.temperature = metrics.temperature ? `${metrics.temperature}°F` : 'Not provided';
    }
    
    return formatted;
  }

  // Analyze symptoms for patterns
  async analyzeSymptoms(symptoms) {
    const analysisKeywords = {
      cardiovascular: ['chest pain', 'shortness of breath', 'palpitations', 'dizziness'],
      neurological: ['headache', 'dizziness', 'confusion', 'numbness'],
      gastrointestinal: ['nausea', 'vomiting', 'stomach pain', 'diarrhea'],
      respiratory: ['cough', 'shortness of breath', 'wheezing', 'chest tightness']
    };
    
    const symptomsLower = symptoms.toLowerCase();
    const systems = [];
    
    Object.entries(analysisKeywords).forEach(([system, keywords]) => {
      const matchedKeywords = keywords.filter(keyword => symptomsLower.includes(keyword));
      if (matchedKeywords.length > 0) {
        systems.push({
          system: system,
          matched_symptoms: matchedKeywords,
          relevance_score: (matchedKeywords.length / keywords.length) * 100
        });
      }
    });
    
    return systems;
  }

  // Calculate initial risk score
  async calculateInitialRiskScore(patientData, vitalSigns) {
    let riskScore = 0;
    const riskFactors = [];
    
    // Age-based risk
    if (patientData.age > 65) {
      riskScore += 20;
      riskFactors.push('Advanced age');
    } else if (patientData.age > 50) {
      riskScore += 10;
      riskFactors.push('Middle age');
    }
    
    // Vital signs risk
    if (vitalSigns.bloodPressure) {
      const { systolic, diastolic } = vitalSigns.bloodPressure;
      if (systolic > 140 || diastolic > 90) {
        riskScore += 25;
        riskFactors.push('Elevated blood pressure');
      }
    }
    
    // Medical history risk
    if (patientData.medicalHistory && patientData.medicalHistory.length > 0) {
      const highRiskConditions = ['diabetes', 'heart disease', 'stroke', 'kidney disease'];
      const hasHighRiskCondition = patientData.medicalHistory.some(h => 
        highRiskConditions.some(condition => 
          h.condition.toLowerCase().includes(condition.toLowerCase())
        )
      );
      
      if (hasHighRiskCondition) {
        riskScore += 30;
        riskFactors.push('High-risk medical history');
      } else {
        riskScore += 10;
        riskFactors.push('Chronic medical conditions');
      }
    }
    
    // Determine risk level
    let level = 'low';
    if (riskScore >= 60) level = 'high';
    else if (riskScore >= 30) level = 'moderate';
    
    return {
      score: Math.min(riskScore, 100),
      level: level,
      factors: riskFactors
    };
  }
}

module.exports = new GeminiDoctorAI();
