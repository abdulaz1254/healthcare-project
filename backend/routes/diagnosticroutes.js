const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Questionnaire = require('../models/qestionnaire');
const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');
const Hospital = require('../models/Hospital');
const TreatmentOutcome = require('../models/TreatmentOutcome');
const MedicalKnowledge = require('../models/MedicalKnowledge');
const ConsultationLog = require('../models/ConsultationLog');
const { authenticateUser } = require('../middleware/auth');
const diagnosticService = require('../services/diagnosticService');
const geminiAI = require('../services/geminiAIService');
const aiModel = require('../services/aiModelService');
const emailService = require('../services/emailService');
const appointmentService = require('../services/appointmentService');
const logger = require('../utils/logger');

const router = express.Router();

// Symptom assessment validation
const symptomAssessmentValidation = [
  body('symptoms').isArray({ min: 1 }).withMessage('At least one symptom is required'),
  body('symptoms.*').notEmpty().withMessage('Symptom description cannot be empty'),
  body('severity_level').optional().isInt({ min: 1, max: 10 }).withMessage('Severity level must be between 1 and 10'),
  body('duration').optional().notEmpty().withMessage('Duration description is required'),
  body('additional_info').optional().isLength({ max: 1000 }).withMessage('Additional info cannot exceed 1000 characters')
];

// Start Diagnostic Session
router.post('/start-assessment', [authenticateUser, ...symptomAssessmentValidation], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      symptoms,
      severity_level = 5,
      duration,
      additional_info,
      affected_body_parts,
      trigger_factors,
      pain_scale
    } = req.body;

    // Get user's latest health data
    const latestHealthRecord = await HealthRecord.findOne({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    if (!latestHealthRecord) {
      return res.status(400).json({
        message: 'Please add your health data first to get accurate diagnostic assessment',
        required_action: 'Visit Health Tracker to record your vital signs',
        redirect_url: '/health-tracker'
      });
    }

    // Check if health data is recent (within 24 hours for accurate diagnosis)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const healthDataRecency = latestHealthRecord.createdAt >= twentyFourHoursAgo;

    // Generate session ID
    const sessionId = generateSessionId();

    // Prepare health context for diagnostic assessment
    const healthContext = {
      vital_signs: {
        blood_pressure: latestHealthRecord.bloodPressure,
        additional_metrics: latestHealthRecord.additionalMetrics,
        recorded_at: latestHealthRecord.createdAt
      },
      user_profile: {
        age: Math.floor((new Date() - new Date(req.user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)),
        gender: req.user.gender,
        medical_history: req.user.medicalHistory || [],
        current_medications: req.user.currentMedications || [],
        allergies: req.user.allergies || [],
        risk_factors: req.user.getRiskFactors ? req.user.getRiskFactors() : []
      },
      current_symptoms: {
        primary_symptoms: symptoms,
        severity_level,
        duration,
        affected_areas: affected_body_parts || [],
        triggers: trigger_factors || [],
        pain_scale: pain_scale || null,
        additional_context: additional_info
      }
    }

    // Generate dynamic questionnaire based on symptoms
    const dynamicQuestions = await diagnosticService.generateDynamicQuestionnaire(
      symptoms,
      healthContext,
      latestHealthRecord
    );

    // Perform initial AI analysis
    const initialAnalysis = await diagnosticService.performInitialAnalysis(
      symptoms,
      healthContext
    );

    // Create questionnaire session
    const questionnaire = new Questionnaire({
      userId: req.user._id,
      sessionId,
      initialSymptoms: symptoms,
      severityLevel: severity_level,
      duration,
      additionalInfo: additional_info,
      healthContext,
      dynamicQuestions,
      initialAnalysis,
      responses: [],
      status: 'in_progress',
      createdAt: new Date()
    });

    await questionnaire.save();

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('diagnostic-session-started', {
      sessionId,
      questionCount: dynamicQuestions.length,
      estimatedTime: Math.ceil(dynamicQuestions.length * 1.5), // 1.5 minutes per question
      timestamp: new Date()
    });

    res.json({
      message: 'Diagnostic assessment started successfully',
      session_info: {
        session_id: sessionId,
        status: 'active',
        created_at: questionnaire.createdAt,
        estimated_completion_time: Math.ceil(dynamicQuestions.length * 1.5)
      },
      health_data_status: {
        is_recent: healthDataRecency,
        last_updated: latestHealthRecord.createdAt,
        recommendation: !healthDataRecency ? 'Consider updating your health data for more accurate assessment' : null
      },
      initial_analysis: {
        preliminary_assessment: initialAnalysis.preliminary_assessment,
        urgency_indicators: initialAnalysis.urgency_indicators,
        immediate_recommendations: initialAnalysis.immediate_recommendations
      },
      questionnaire: {
        total_questions: dynamicQuestions.length,
        question_categories: [...new Set(dynamicQuestions.map(q => q.category))],
        first_question: dynamicQuestions[0] || null
      },
      emergency_notice: initialAnalysis.urgency_indicators.includes('emergency') 
        ? 'Based on your symptoms, consider seeking immediate medical attention' 
        : null
    });

  } catch (error) {
    logger.error('Error starting diagnostic assessment:', error);
    res.status(500).json({
      message: 'Failed to start diagnostic assessment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Next Question
router.get('/session/:sessionId/next-question', authenticateUser, async (req, res) => {
  try {
    const { sessionId } = req.params;

    const questionnaire = await Questionnaire.findOne({
      sessionId,
      userId: req.user._id,
      status: 'in_progress'
    });

    if (!questionnaire) {
      return res.status(404).json({
        message: 'Diagnostic session not found or already completed'
      });
    }

    // Determine next question based on responses
    const nextQuestion = await diagnosticService.getNextQuestion(
      questionnaire.dynamicQuestions,
      questionnaire.responses,
      questionnaire.healthContext
    );

    if (!nextQuestion) {
      return res.json({
        message: 'All questions completed',
        next_action: 'submit_responses',
        completion_percentage: 100,
        ready_for_analysis: true
      });
    }

    // Calculate progress
    const progress = Math.round((questionnaire.responses.length / questionnaire.dynamicQuestions.length) * 100);

    // Add adaptive questioning based on previous answers
    const adaptiveContext = await diagnosticService.generateAdaptiveContext(
      questionnaire.responses,
      questionnaire.initialSymptoms
    );

    res.json({
      question: {
        id: nextQuestion.id,
        question: nextQuestion.question,
        type: nextQuestion.type,
        options: nextQuestion.options || null,
        validation_rules: nextQuestion.validation,
        category: nextQuestion.category,
        importance: nextQuestion.importance || 'medium',
        help_text: nextQuestion.help_text,
        medical_context: nextQuestion.medical_context
      },
      progress: {
        current_question: questionnaire.responses.length + 1,
        total_questions: questionnaire.dynamicQuestions.length,
        percentage: progress,
        estimated_remaining_time: Math.ceil((questionnaire.dynamicQuestions.length - questionnaire.responses.length) * 1.5)
      },
      adaptive_context: adaptiveContext,
      session_info: {
        session_id: sessionId,
        started_at: questionnaire.createdAt,
        can_skip: nextQuestion.required !== true
      }
    });

  } catch (error) {
    logger.error('Error getting next question:', error);
    res.status(500).json({
      message: 'Failed to get next question',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Submit Response to Question
router.post('/session/:sessionId/respond', [
  authenticateUser,
  body('question_id').notEmpty().withMessage('Question ID is required'),
  body('answer').notEmpty().withMessage('Answer is required'),
  body('confidence_level').optional().isInt({ min: 1, max: 5 }),
  body('additional_notes').optional().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { sessionId } = req.params;
    const { question_id, answer, confidence_level, additional_notes, response_time } = req.body;

    const questionnaire = await Questionnaire.findOne({
      sessionId,
      userId: req.user._id,
      status: 'in_progress'
    });

    if (!questionnaire) {
      return res.status(404).json({
        message: 'Diagnostic session not found or already completed'
      });
    }

    // Validate the question exists
    const question = questionnaire.dynamicQuestions.find(q => q.id === question_id);
    if (!question) {
      return res.status(400).json({
        message: 'Invalid question ID'
      });
    }

    // Validate answer format based on question type
    const answerValidation = await diagnosticService.validateAnswer(question, answer);
    if (!answerValidation.isValid) {
      return res.status(400).json({
        message: 'Invalid answer format',
        validation_error: answerValidation.error
      });
    }

    // Add response
    const response = {
      question_id,
      question_text: question.question,
      answer,
      confidence_level: confidence_level || 3,
      additional_notes,
      response_time: response_time || null,
      answered_at: new Date()
    };

    questionnaire.responses.push(response);

    // Check if this response triggers immediate analysis
    const triggerAnalysis = await diagnosticService.checkImmediateTriggers(response, question);
    
    if (triggerAnalysis.immediate_attention_required) {
      questionnaire.urgentFlags.push({
        triggered_by: question_id,
        flag_type: triggerAnalysis.flag_type,
        message: triggerAnalysis.message,
        triggered_at: new Date()
      });
    }

    await questionnaire.save();

    // Generate follow-up questions if needed
    const followUpQuestions = await diagnosticService.generateFollowUpQuestions(
      response,
      question,
      questionnaire.responses
    );

    if (followUpQuestions.length > 0) {
      questionnaire.dynamicQuestions.push(...followUpQuestions);
      await questionnaire.save();
    }

    // Calculate updated progress
    const progress = Math.round((questionnaire.responses.length / questionnaire.dynamicQuestions.length) * 100);

    res.json({
      message: 'Response recorded successfully',
      response_id: response._id || questionnaire.responses.length,
      progress: {
        current_question: questionnaire.responses.length,
        total_questions: questionnaire.dynamicQuestions.length,
        percentage: progress
      },
      urgent_flags: triggerAnalysis.immediate_attention_required ? {
        flag_triggered: true,
        flag_type: triggerAnalysis.flag_type,
        message: triggerAnalysis.message,
        recommended_action: triggerAnalysis.recommended_action
      } : null,
      follow_up_added: followUpQuestions.length,
      next_action: progress >= 100 ? 'complete_assessment' : 'continue_questions'
    });

  } catch (error) {
    logger.error('Error submitting response:', error);
    res.status(500).json({
      message: 'Failed to submit response',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Complete Diagnostic Assessment
router.post('/session/:sessionId/complete', authenticateUser, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { early_completion_reason, patient_notes } = req.body;

    const questionnaire = await Questionnaire.findOne({
      sessionId,
      userId: req.user._id,
      status: 'in_progress'
    });

    if (!questionnaire) {
      return res.status(404).json({
        message: 'Diagnostic session not found or already completed'
      });
    }

    // Check if minimum required questions are answered
    const requiredQuestions = questionnaire.dynamicQuestions.filter(q => q.required === true);
    const answeredRequired = requiredQuestions.filter(q => 
      questionnaire.responses.some(r => r.question_id === q.id)
    );

    const completionPercentage = (questionnaire.responses.length / questionnaire.dynamicQuestions.length) * 100;

    if (answeredRequired.length < requiredQuestions.length && completionPercentage < 70) {
      return res.status(400).json({
        message: 'Insufficient responses for accurate diagnosis',
        required_questions_remaining: requiredQuestions.length - answeredRequired.length,
        completion_percentage: Math.round(completionPercentage),
        minimum_required: 70
      });
    }

    // Perform comprehensive AI analysis
    logger.info(`Starting comprehensive analysis for session ${sessionId}`);

    const [
      diagnosticAnalysis,
      geminiAnalysis,
      treatmentRecommendations,
      riskAssessment
    ] = await Promise.all([
      diagnosticService.performComprehensiveAnalysis(questionnaire),
      geminiAI.consultWithAI(
        req.user._id,
        questionnaire.healthContext.user_profile,
        questionnaire.initialSymptoms.join(', '),
        questionnaire.healthContext.vital_signs,
        sessionId
      ),
      diagnosticService.generateTreatmentRecommendations(questionnaire),
      diagnosticService.calculateRiskAssessment(questionnaire)
    ]);

    // Combine analyses for comprehensive result
    const finalAnalysis = await diagnosticService.combineDiagnosticResults(
      diagnosticAnalysis,
      geminiAnalysis,
      treatmentRecommendations,
      riskAssessment
    );

    // Update questionnaire with final analysis
    questionnaire.status = 'completed';
    questionnaire.completedAt = new Date();
    questionnaire.earlyCompletionReason = early_completion_reason;
    questionnaire.patientNotes = patient_notes;
    questionnaire.finalAnalysis = finalAnalysis;
    questionnaire.completionPercentage = Math.round(completionPercentage);

    await questionnaire.save();

    // Create consultation log
    const consultationLog = new ConsultationLog({
      userId: req.user._id,
      conversationId: sessionId,
      medicalContext: questionnaire.healthContext,
      aiResponse: finalAnalysis,
      source: 'diagnostic_assessment',
      questionnaireId: questionnaire._id
    });

    await consultationLog.save();

    // Send analysis results email
    await sendDiagnosticResultsEmail(req.user, questionnaire, finalAnalysis);

    // Determine next steps
    const nextSteps = await generateNextSteps(finalAnalysis, req.user._id);

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user-${req.user._id}`).emit('diagnostic-completed', {
      sessionId,
      urgencyLevel: finalAnalysis.urgency_assessment.level,
      requiresAppointment: finalAnalysis.recommendations.requires_medical_consultation,
      timestamp: new Date()
    });

    res.json({
      message: 'Diagnostic assessment completed successfully',
      session_summary: {
        session_id: sessionId,
        completed_at: questionnaire.completedAt,
        questions_answered: questionnaire.responses.length,
        completion_percentage: questionnaire.completionPercentage,
        analysis_confidence: finalAnalysis.confidence_score
      },
      diagnostic_results: {
        primary_assessment: finalAnalysis.primary_diagnosis,
        confidence_level: finalAnalysis.confidence_score,
        urgency_assessment: finalAnalysis.urgency_assessment,
        differential_diagnoses: finalAnalysis.differential_diagnoses.slice(0, 3),
        risk_factors_identified: finalAnalysis.risk_factors
      },
      recommendations: {
        immediate_actions: finalAnalysis.recommendations.immediate_actions,
        lifestyle_modifications: finalAnalysis.recommendations.lifestyle_changes,
        monitoring_instructions: finalAnalysis.recommendations.monitoring_plan,
        when_to_seek_help: finalAnalysis.recommendations.emergency_indicators
      },
      treatment_options: {
        conservative_treatment: finalAnalysis.treatment_recommendations.conservative,
        medical_treatment: finalAnalysis.treatment_recommendations.medical,
        requires_prescription: finalAnalysis.treatment_recommendations.requires_prescription
      },
      next_steps: nextSteps,
      follow_up: {
        recommended_timeline: finalAnalysis.follow_up.timeline,
        monitoring_frequency: finalAnalysis.follow_up.monitoring_frequency,
        warning_signs: finalAnalysis.follow_up.warning_signs
      },
      educational_resources: await getEducationalResources(finalAnalysis.primary_diagnosis),
      disclaimer: "This AI diagnostic assessment is for informational purposes only and does not replace professional medical diagnosis. Always consult healthcare providers for medical concerns."
    });

  } catch (error) {
    logger.error('Error completing diagnostic assessment:', error);
    res.status(500).json({
      message: 'Failed to complete diagnostic assessment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Diagnostic History
router.get('/history', [
  authenticateUser,
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('status').optional().isIn(['completed', 'in_progress', 'abandoned']),
  query('date_from').optional().isISO8601(),
  query('date_to').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      page = 1,
      limit = 20,
      status,
      date_from,
      date_to
    } = req.query;

    // Build query
    const query = { userId: req.user._id };

    if (status) {
      query.status = status;
    }

    if (date_from || date_to) {
      query.createdAt = {};
      if (date_from) query.createdAt.$gte = new Date(date_from);
      if (date_to) query.createdAt.$lte = new Date(date_to);
    }

    const questionnaires = await Questionnaire.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('sessionId createdAt completedAt status initialSymptoms severityLevel finalAnalysis completionPercentage')
      .lean();

    const totalQuestionnaires = await Questionnaire.countDocuments(query);

    // Enhance with summary information
    const enhancedHistory = questionnaires.map(q => ({
      session_id: q.sessionId,
      created_at: q.createdAt,
      completed_at: q.completedAt,
      status: q.status,
      primary_symptoms: q.initialSymptoms?.slice(0, 3) || [],
      severity_level: q.severityLevel,
      completion_percentage: q.completionPercentage || 0,
      primary_assessment: q.finalAnalysis?.primary_diagnosis?.condition || 'Assessment not completed',
      confidence_level: q.finalAnalysis?.confidence_score || 0,
      urgency_level: q.finalAnalysis?.urgency_assessment?.level || 'unknown',
      required_follow_up: q.finalAnalysis?.recommendations?.requires_medical_consultation || false
    }));

    // Get summary statistics
    const summaryStats = await getDiagnosticSummaryStats(req.user._id);

    res.json({
      diagnostic_history: enhancedHistory,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(totalQuestionnaires / limit),
        total_assessments: totalQuestionnaires,
        has_next: page * limit < totalQuestionnaires,
        has_prev: page > 1
      },
      summary_statistics: summaryStats,
      filters_applied: {
        status,
        date_range: date_from || date_to ? { from: date_from, to: date_to } : null
      }
    });

  } catch (error) {
    logger.error('Error fetching diagnostic history:', error);
    res.status(500).json({
      message: 'Failed to fetch diagnostic history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Specific Diagnostic Result
router.get('/session/:sessionId/results', authenticateUser, async (req, res) => {
  try {
    const { sessionId } = req.params;

    const questionnaire = await Questionnaire.findOne({
      sessionId,
      userId: req.user._id,
      status: 'completed'
    }).lean();

    if (!questionnaire) {
      return res.status(404).json({
        message: 'Diagnostic session not found or not completed'
      });
    }

    // Get related appointments if any were booked based on this assessment
    const relatedAppointments = await findRelatedAppointments(sessionId);

    // Get treatment outcomes if any treatments were followed
    const treatmentOutcomes = await TreatmentOutcome.find({
      userId: req.user._id,
      consultationLogId: { $in: await ConsultationLog.find({ conversationId: sessionId }).select('_id') }
    });

    res.json({
      session_info: {
        session_id: questionnaire.sessionId,
        created_at: questionnaire.createdAt,
        completed_at: questionnaire.completedAt,
        completion_percentage: questionnaire.completionPercentage,
        total_responses: questionnaire.responses?.length || 0
      },
      initial_presentation: {
        symptoms: questionnaire.initialSymptoms,
        severity_level: questionnaire.severityLevel,
        duration: questionnaire.duration,
        additional_info: questionnaire.additionalInfo
      },
      diagnostic_results: questionnaire.finalAnalysis,
      health_context_at_time: {
        age_at_assessment: questionnaire.healthContext?.user_profile?.age,
        vital_signs: questionnaire.healthContext?.vital_signs,
        medical_history: questionnaire.healthContext?.user_profile?.medical_history?.length || 0,
        medications: questionnaire.healthContext?.user_profile?.current_medications?.length || 0
      },
      follow_up_actions: {
        appointments_booked: relatedAppointments.length,
        appointments: relatedAppointments,
        treatment_outcomes: treatmentOutcomes.length,
        outcomes_summary: treatmentOutcomes.map(outcome => ({
          treatment_type: outcome.treatmentType,
          effectiveness_score: outcome.effectivenessScore,
          status: outcome.status
        }))
      },
      educational_resources: await getEducationalResources(questionnaire.finalAnalysis?.primary_diagnosis?.condition),
      export_options: {
        pdf_available: true,
        share_with_doctor: true,
        download_url: `/api/diagnostic/session/${sessionId}/export`
      }
    });

  } catch (error) {
    logger.error('Error fetching diagnostic results:', error);
    res.status(500).json({
      message: 'Failed to fetch diagnostic results',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Export Diagnostic Results
router.get('/session/:sessionId/export', [
  authenticateUser,
  query('format').optional().isIn(['pdf', 'json']).withMessage('Format must be pdf or json')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { sessionId } = req.params;
    const { format = 'pdf' } = req.query;

    const questionnaire = await Questionnaire.findOne({
      sessionId,
      userId: req.user._id,
      status: 'completed'
    });

    if (!questionnaire) {
      return res.status(404).json({
        message: 'Diagnostic session not found or not completed'
      });
    }

    if (format === 'json') {
      const exportData = {
        export_info: {
          exported_at: new Date(),
          session_id: sessionId,
          patient_id: req.user._id,
          export_format: 'json'
        },
        patient_info: {
          name: `${req.user.firstName} ${req.user.lastName}`,
          age_at_assessment: questionnaire.healthContext?.user_profile?.age,
          gender: req.user.gender
        },
        assessment_summary: {
          created_at: questionnaire.createdAt,
          completed_at: questionnaire.completedAt,
          initial_symptoms: questionnaire.initialSymptoms,
          total_questions: questionnaire.dynamicQuestions?.length || 0,
          total_responses: questionnaire.responses?.length || 0
        },
        diagnostic_results: questionnaire.finalAnalysis,
        responses: questionnaire.responses,
        health_context: questionnaire.healthContext,
        disclaimer: "This diagnostic assessment is for informational purposes only and does not replace professional medical diagnosis."
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=diagnostic-results-${sessionId}.json`);
      res.json(exportData);
    } else {
      // Generate PDF
      const pdfBuffer = await generateDiagnosticPDF(questionnaire, req.user);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=diagnostic-results-${sessionId}.pdf`);
      res.send(pdfBuffer);
    }

  } catch (error) {
    logger.error('Error exporting diagnostic results:', error);
    res.status(500).json({
      message: 'Failed to export diagnostic results',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Submit Treatment Feedback
router.post('/session/:sessionId/treatment-feedback', [
  authenticateUser,
  body('followed_recommendations').isBoolean().withMessage('Followed recommendations must be true or false'),
  body('effectiveness_rating').isInt({ min: 1, max: 10 }).withMessage('Effectiveness rating must be between 1 and 10'),
  body('side_effects').optional().isArray(),
  body('improvement_percentage').isInt({ min: 0, max: 100 }).withMessage('Improvement percentage must be between 0 and 100'),
  body('additional_feedback').optional().isLength({ max: 1000 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { sessionId } = req.params;
    const {
      followed_recommendations,
      effectiveness_rating,
      side_effects,
      improvement_percentage,
      additional_feedback,
      time_to_improvement,
      would_recommend_ai
    } = req.body;

    // Find the consultation log for this session
    const consultationLog = await ConsultationLog.findOne({
      conversationId: sessionId,
      userId: req.user._id
    });

    if (!consultationLog) {
      return res.status(404).json({
        message: 'Diagnostic session not found'
      });
    }

    // Create treatment outcome record
    const treatmentOutcome = new TreatmentOutcome({
      userId: req.user._id,
      consultationLogId: consultationLog._id,
      sessionId: sessionId,
      followedRecommendations: followed_recommendations,
      effectivenessScore: effectiveness_rating * 10, // Convert to 0-100 scale
      improvementPercentage: improvement_percentage,
      sideEffectsExperienced: side_effects || [],
      timeToImprovement: time_to_improvement,
      userFeedback: {
        symptoms_improved: improvement_percentage > 50,
        side_effects_experienced: side_effects && side_effects.length > 0,
        would_recommend: would_recommend_ai,
        satisfaction_score: Math.round(effectiveness_rating / 2), // Convert to 1-5 scale
        additional_comments: additional_feedback
      },
      status: improvement_percentage >= 80 ? 'completed' : improvement_percentage >= 50 ? 'ongoing' : 'minimal_improvement',
      submittedAt: new Date()
    });

    await treatmentOutcome.save();

    // Update consultation log with feedback
    consultationLog.userFeedback = {
      helpfulness_rating: Math.round(effectiveness_rating / 2),
      accuracy_rating: followed_recommendations ? Math.round(effectiveness_rating / 2) : Math.max(1, Math.round(effectiveness_rating / 3)),
      followed_recommendations,
      outcome_after_treatment: `${improvement_percentage}% improvement`,
      additional_comments: additional_feedback,
      feedback_date: new Date()
    };

    await consultationLog.save();

    // Trigger model retraining if significant data points collected
    const recentOutcomes = await TreatmentOutcome.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });

    if (recentOutcomes >= 10) {
      // Trigger background AI model retraining
      aiModel.trainModel().catch(err => logger.error('Model training error:', err));
    }

    res.json({
      message: 'Treatment feedback submitted successfully',
      feedback_summary: {
        effectiveness_rating: effectiveness_rating,
        improvement_percentage: improvement_percentage,
        followed_recommendations: followed_recommendations,
        outcome_status: treatmentOutcome.status
      },
      impact: {
        helps_improve_ai: true,
        contributes_to_research: true,
        may_help_others: true
      },
      next_steps: improvement_percentage < 50 ? [
        'Consider consulting with a healthcare provider',
        'Monitor symptoms closely',
        'Contact emergency services if symptoms worsen'
      ] : [
        'Continue current treatment approach',
        'Monitor for any changes',
        'Schedule follow-up if symptoms return'
      ]
    });

  } catch (error) {
    logger.error('Error submitting treatment feedback:', error);
    res.status(500).json({
      message: 'Failed to submit treatment feedback',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Similar Cases (for research and validation)
router.get('/similar-cases', [
  authenticateUser,
  body('symptoms').isArray({ min: 1 }),
  body('age_range').optional().isObject(),
  body('gender').optional().isIn(['male', 'female', 'other']),
  body('anonymized').optional().isBoolean()
], async (req, res) => {
  try {
    const { symptoms, age_range, gender, anonymized = true } = req.body;
    const userAge = Math.floor((new Date() - new Date(req.user.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));

    // Find similar cases based on symptoms and demographics
    const similarCases = await findSimilarDiagnosticCases({
      symptoms,
      userAge,
      userGender: req.user.gender,
      ageRange: age_range,
      targetGender: gender,
      anonymized
    });

    res.json({
      similar_cases: similarCases,
      search_criteria: {
        symptoms_searched: symptoms,
        age_range_used: age_range || `${userAge - 10} to ${userAge + 10}`,
        gender_filter: gender || 'all'
      },
      educational_value: {
        total_cases_found: similarCases.length,
        average_diagnostic_confidence: similarCases.length > 0 ? 
          Math.round(similarCases.reduce((sum, c) => sum + c.confidence_score, 0) / similarCases.length) : 0,
        common_outcomes: await getCommonOutcomes(similarCases)
      },
      privacy_notice: anonymized ? 
        'All case data has been anonymized to protect patient privacy' : 
        'Data includes anonymized clinical information only',
      disclaimer: 'Similar cases are for educational purposes only and do not constitute medical advice'
    });

  } catch (error) {
    logger.error('Error fetching similar cases:', error);
    res.status(500).json({
      message: 'Failed to fetch similar cases',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get Diagnostic Analytics (for healthcare providers - if implemented)
router.get('/analytics/patterns', [
  authenticateUser,
  query('timeframe').optional().isIn(['week', 'month', 'quarter', 'year']),
  query('condition').optional().notEmpty()
], async (req, res) => {
  try {
    const { timeframe = 'month', condition } = req.query;

    // Only allow users to see their own diagnostic patterns
    const analytics = await generateUserDiagnosticAnalytics(req.user._id, timeframe, condition);

    res.json({
      analytics,
      user_id: req.user._id,
      timeframe,
      condition_filter: condition,
      generated_at: new Date(),
      privacy_notice: 'This analytics data is private to your account only'
    });

  } catch (error) {
    logger.error('Error generating diagnostic analytics:', error);
    res.status(500).json({
      message: 'Failed to generate diagnostic analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper Functions

function generateSessionId() {
  return `diagnostic_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

async function sendDiagnosticResultsEmail(user, questionnaire, analysis) {
  try {
    await emailService.sendEmail({
      to: user.email,
      subject: 'Your Diagnostic Assessment Results - Healthcare AI Platform',
      template: 'diagnostic-results',
      data: {
        patientName: `${user.firstName} ${user.lastName}`,
        sessionId: questionnaire.sessionId,
        completedAt: questionnaire.completedAt,
        primaryAssessment: analysis.primary_diagnosis?.condition,
        confidenceLevel: analysis.confidence_score,
        urgencyLevel: analysis.urgency_assessment?.level,
        immediateActions: analysis.recommendations?.immediate_actions?.slice(0, 3),
        requiresConsultation: analysis.recommendations?.requires_medical_consultation,
        resultsUrl: `${process.env.FRONTEND_URL}/diagnostic/results/${questionnaire.sessionId}`
      }
    });
  } catch (error) {
    logger.error('Error sending diagnostic results email:', error);
  }
}

async function generateNextSteps(analysis, userId) {
  const nextSteps = [];

  // Emergency care
  if (analysis.urgency_assessment.level === 'emergency' || analysis.urgency_assessment.level === 'critical') {
    nextSteps.push({
      priority: 'critical',
      action: 'seek_emergency_care',
      title: 'Seek Emergency Medical Care',
      description: 'Based on your symptoms, immediate medical attention is recommended',
      timeframe: 'immediately',
      contact_info: {
        emergency_services: '911',
        urgent_care_finder: '/find-urgent-care'
      }
    });
  }

  // Doctor consultation
  if (analysis.recommendations.requires_medical_consultation) {
    const recommendedSpecialization = analysis.recommendations.recommended_specialization || 'general_medicine';
    
    nextSteps.push({
      priority: 'high',
      action: 'book_appointment',
      title: 'Schedule Medical Consultation',
      description: `Book an appointment with a ${recommendedSpecialization} specialist`,
      timeframe: analysis.urgency_assessment.level === 'high' ? 'within 24 hours' : 'within 1 week',
              booking_info: {
          specialization: recommendedSpecialization,
          booking_url: `/appointments/book?specialization=${recommendedSpecialization}&diagnostic_session=${userId}`,
          preparation_notes: [
            'Bring this diagnostic assessment report',
            'List all current medications',
            'Prepare to describe symptom timeline'
          ]
        }
      }
    );
  }

  // Self-care recommendations
  if (analysis.treatment_recommendations.conservative && analysis.treatment_recommendations.conservative.length > 0) {
    nextSteps.push({
      priority: 'medium',
      action: 'follow_self_care',
      title: 'Follow Self-Care Recommendations',
      description: 'Begin recommended self-care measures while monitoring symptoms',
      timeframe: 'start immediately',
      self_care_plan: analysis.treatment_recommendations.conservative.slice(0, 5)
    });
  }

  // Follow-up monitoring
  nextSteps.push({
    priority: 'medium',
    action: 'monitor_symptoms',
    title: 'Monitor Your Symptoms',
    description: 'Track symptom changes and follow monitoring guidelines',
    timeframe: 'ongoing',
    monitoring_plan: {
      frequency: analysis.follow_up.monitoring_frequency || 'daily',
      warning_signs: analysis.follow_up.warning_signs?.slice(0, 3),
      when_to_seek_help: analysis.recommendations.emergency_indicators?.slice(0, 2)
    }
  });

  // Educational resources
  if (analysis.primary_diagnosis?.condition) {
    nextSteps.push({
      priority: 'low',
      action: 'learn_about_condition',
      title: 'Learn About Your Condition',
      description: `Educational resources about ${analysis.primary_diagnosis.condition}`,
      timeframe: 'when convenient',
      resources_url: `/education/${analysis.primary_diagnosis.condition.toLowerCase().replace(/\s+/g, '-')}`
    });
  }

  return nextSteps;
}

async function getEducationalResources(condition) {
  if (!condition) return [];

  try {
    // This would query a medical education database
    // For now, returning structured educational content
    const resources = await MedicalKnowledge.findOne({
      condition: new RegExp(condition, 'i')
    });

    if (!resources) {
      return [
        {
          type: 'general',
          title: 'Understanding Your Symptoms',
          description: 'General information about symptom monitoring and self-care',
          url: '/education/general-symptoms',
          source: 'Healthcare AI Platform'
        }
      ];
    }

    return [
      {
        type: 'condition_overview',
        title: `Understanding ${condition}`,
        description: resources.description || `Learn about ${condition}, its causes, and management`,
        content_points: [
          'What is this condition',
          'Common causes and risk factors',
          'Typical symptoms and progression',
          'Treatment options available',
          'Lifestyle modifications',
          'When to seek medical help'
        ],
        source: 'Medical Knowledge Base'
      },
      {
        type: 'self_care',
        title: 'Self-Care Guidelines',
        description: 'Evidence-based self-care recommendations',
        recommendations: resources.lifestyleInterventions || [],
        source: 'Clinical Guidelines'
      },
      {
        type: 'prevention',
        title: 'Prevention Strategies',
        description: 'How to prevent recurrence or worsening',
        prevention_tips: generatePreventionTips(condition),
        source: 'Preventive Medicine Guidelines'
      }
    ];
  } catch (error) {
    logger.error('Error getting educational resources:', error);
    return [];
  }
}

function generatePreventionTips(condition) {
  const generalTips = [
    'Maintain a healthy lifestyle with regular exercise',
    'Follow a balanced diet rich in nutrients',
    'Get adequate sleep (7-9 hours per night)',
    'Manage stress through relaxation techniques',
    'Stay hydrated throughout the day',
    'Avoid smoking and limit alcohol consumption'
  ];

  // Add condition-specific tips
  const conditionSpecific = {
    'hypertension': [
      'Monitor blood pressure regularly',
      'Reduce sodium intake',
      'Maintain healthy weight'
    ],
    'diabetes': [
      'Monitor blood sugar levels',
      'Follow diabetic diet guidelines',
      'Take medications as prescribed'
    ],
    'anxiety': [
      'Practice mindfulness and meditation',
      'Maintain regular sleep schedule',
      'Limit caffeine intake'
    ],
    'depression': [
      'Stay socially connected',
      'Engage in regular physical activity',
      'Seek professional support when needed'
    ]
  };

  const specific = conditionSpecific[condition.toLowerCase()] || [];
  return [...generalTips, ...specific].slice(0, 8);
}

async function getDiagnosticSummaryStats(userId) {
  try {
    const [
      totalAssessments,
      completedAssessments,
      averageCompletionTime,
      mostCommonSymptoms,
      riskLevelDistribution
    ] = await Promise.all([
      Questionnaire.countDocuments({ userId }),
      Questionnaire.countDocuments({ userId, status: 'completed' }),
      calculateAverageCompletionTime(userId),
      getMostCommonSymptoms(userId),
      getRiskLevelDistribution(userId)
    ]);

    return {
      total_assessments: totalAssessments,
      completed_assessments: completedAssessments,
      completion_rate: totalAssessments > 0 ? Math.round((completedAssessments / totalAssessments) * 100) : 0,
      average_completion_time_minutes: averageCompletionTime,
      most_common_symptoms: mostCommonSymptoms,
      risk_level_distribution: riskLevelDistribution,
      last_assessment: await getLastAssessmentDate(userId)
    };
  } catch (error) {
    logger.error('Error getting diagnostic summary stats:', error);
    return {};
  }
}

async function calculateAverageCompletionTime(userId) {
  try {
    const completedAssessments = await Questionnaire.find({
      userId,
      status: 'completed',
      completedAt: { $exists: true }
    }).select('createdAt completedAt');

    if (completedAssessments.length === 0) return 0;

    const totalTime = completedAssessments.reduce((sum, assessment) => {
      const timeSpent = new Date(assessment.completedAt) - new Date(assessment.createdAt);
      return sum + timeSpent;
    }, 0);

    return Math.round((totalTime / completedAssessments.length) / (1000 * 60)); // Convert to minutes
  } catch (error) {
    return 0;
  }
}

async function getMostCommonSymptoms(userId) {
  try {
    const assessments = await Questionnaire.find({
      userId,
      status: 'completed'
    }).select('initialSymptoms');

    const symptomCounts = {};
    assessments.forEach(assessment => {
      assessment.initialSymptoms?.forEach(symptom => {
        symptomCounts[symptom.toLowerCase()] = (symptomCounts[symptom.toLowerCase()] || 0) + 1;
      });
    });

    return Object.entries(symptomCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([symptom, count]) => ({ symptom, frequency: count }));
  } catch (error) {
    return [];
  }
}

async function getRiskLevelDistribution(userId) {
  try {
    const assessments = await Questionnaire.find({
      userId,
      status: 'completed',
      'finalAnalysis.urgency_assessment.level': { $exists: true }
    }).select('finalAnalysis.urgency_assessment.level');

    const distribution = { low: 0, moderate: 0, high: 0, critical: 0, emergency: 0 };
    
    assessments.forEach(assessment => {
      const level = assessment.finalAnalysis?.urgency_assessment?.level;
      if (distribution[level] !== undefined) {
        distribution[level]++;
      }
    });

    return distribution;
  } catch (error) {
    return { low: 0, moderate: 0, high: 0, critical: 0, emergency: 0 };
  }
}

async function getLastAssessmentDate(userId) {
  try {
    const lastAssessment = await Questionnaire.findOne({
      userId,
      status: 'completed'
    }).sort({ completedAt: -1 }).select('completedAt');

    return lastAssessment?.completedAt || null;
  } catch (error) {
    return null;
  }
}

async function findRelatedAppointments(sessionId) {
  try {
    // Find appointments that were booked with this diagnostic session as reference
    const appointments = await require('../models/Appointment').find({
      aiRecommendationId: sessionId
    }).populate('hospitalId', 'name').select('_id hospitalId doctorName appointmentDate status');

    return appointments.map(apt => ({
      appointment_id: apt._id,
      hospital_name: apt.hospitalId?.name,
      doctor_name: apt.doctorName,
      appointment_date: apt.appointmentDate,
      status: apt.status
    }));
  } catch (error) {
    logger.error('Error finding related appointments:', error);
    return [];
  }
}

async function generateDiagnosticPDF(questionnaire, user) {
  try {
    // This would integrate with a PDF generation library like PDFKit or Puppeteer
    // Mock implementation for now
    const pdfData = {
      header: {
        title: 'Diagnostic Assessment Report',
        patient_name: `${user.firstName} ${user.lastName}`,
        date: questionnaire.completedAt,
        session_id: questionnaire.sessionId
      },
      assessment_summary: {
        initial_symptoms: questionnaire.initialSymptoms,
        severity_level: questionnaire.severityLevel,
        completion_percentage: questionnaire.completionPercentage,
        total_questions: questionnaire.dynamicQuestions?.length
      },
      diagnostic_results: questionnaire.finalAnalysis,
      recommendations: questionnaire.finalAnalysis?.recommendations,
      health_context: questionnaire.healthContext,
      disclaimer: 'This diagnostic assessment is for informational purposes only and does not replace professional medical diagnosis.'
    };

    // In production, this would generate an actual PDF buffer
    // For now, return a mock buffer
    return Buffer.from(JSON.stringify(pdfData));
  } catch (error) {
    logger.error('Error generating diagnostic PDF:', error);
    throw error;
  }
}

async function findSimilarDiagnosticCases(criteria) {
  try {
    const { symptoms, userAge, userGender, ageRange, targetGender, anonymized } = criteria;

    // Build query for similar cases
    const query = {
      status: 'completed',
      'finalAnalysis': { $exists: true }
    };

    // Add symptom similarity search
    if (symptoms && symptoms.length > 0) {
      query.initialSymptoms = { $in: symptoms.map(s => new RegExp(s, 'i')) };
    }

    // Find similar cases
    const similarCases = await Questionnaire.find(query)
      .populate('userId', 'dateOfBirth gender')
      .limit(20)
      .select('sessionId initialSymptoms finalAnalysis completionPercentage userId createdAt')
      .lean();

    // Filter by age and gender if specified
    const filteredCases = similarCases.filter(case_ => {
      if (!case_.userId) return false;

      const caseAge = Math.floor((new Date() - new Date(case_.userId.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
      
      // Age filtering
      if (ageRange) {
        if (caseAge < ageRange.min || caseAge > ageRange.max) return false;
      } else {
        // Default: within 10 years of user's age
        if (Math.abs(caseAge - userAge) > 10) return false;
      }

      // Gender filtering
      if (targetGender && case_.userId.gender !== targetGender) return false;

      return true;
    });

    // Anonymize and format cases
    return filteredCases.map(case_ => ({
      case_id: anonymized ? `case_${Math.random().toString(36).substr(2, 8)}` : case_.sessionId,
      age_group: categorizeAge(Math.floor((new Date() - new Date(case_.userId.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000))),
      gender: anonymized ? case_.userId.gender : case_.userId.gender,
      symptoms: case_.initialSymptoms,
      primary_diagnosis: case_.finalAnalysis?.primary_diagnosis?.condition,
      confidence_score: case_.finalAnalysis?.confidence_score || 0,
      urgency_level: case_.finalAnalysis?.urgency_assessment?.level,
      treatment_approach: case_.finalAnalysis?.treatment_recommendations?.medical?.slice(0, 2),
      assessment_date: anonymized ? null : case_.createdAt,
      outcome_category: categorizeDiagnosticOutcome(case_.finalAnalysis)
    }));
  } catch (error) {
    logger.error('Error finding similar diagnostic cases:', error);
    return [];
  }
}

function categorizeAge(age) {
  if (age < 18) return 'pediatric';
  if (age < 30) return 'young_adult';
  if (age < 50) return 'adult';
  if (age < 65) return 'middle_aged';
  return 'senior';
}

function categorizeDiagnosticOutcome(finalAnalysis) {
  if (!finalAnalysis) return 'unknown';

  const urgencyLevel = finalAnalysis.urgency_assessment?.level;
  const requiresConsultation = finalAnalysis.recommendations?.requires_medical_consultation;

  if (urgencyLevel === 'emergency' || urgencyLevel === 'critical') return 'high_priority';
  if (urgencyLevel === 'high' || requiresConsultation) return 'medical_attention_needed';
  if (urgencyLevel === 'moderate') return 'monitoring_recommended';
  return 'self_care_appropriate';
}

async function getCommonOutcomes(similarCases) {
  if (similarCases.length === 0) return [];

  const outcomeCounts = {};
  similarCases.forEach(case_ => {
    const outcome = case_.outcome_category;
    outcomeCounts[outcome] = (outcomeCounts[outcome] || 0) + 1;
  });

  return Object.entries(outcomeCounts)
    .sort(([,a], [,b]) => b - a)
    .map(([outcome, count]) => ({
      outcome_type: outcome,
      frequency: count,
      percentage: Math.round((count / similarCases.length) * 100)
    }));
}

async function generateUserDiagnosticAnalytics(userId, timeframe, conditionFilter) {
  try {
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (timeframe) {
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    const query = {
      userId,
      createdAt: { $gte: startDate, $lte: endDate },
      status: 'completed'
    };

    if (conditionFilter) {
      query['finalAnalysis.primary_diagnosis.condition'] = new RegExp(conditionFilter, 'i');
    }

    const assessments = await Questionnaire.find(query)
      .select('createdAt initialSymptoms finalAnalysis severityLevel completionPercentage')
      .lean();

    if (assessments.length === 0) {
      return {
        message: 'No diagnostic assessments found for the specified timeframe',
        timeframe,
        condition_filter: conditionFilter
      };
    }

    // Generate analytics
    const analytics = {
      summary: {
        total_assessments: assessments.length,
        timeframe,
        date_range: { start: startDate, end: endDate }
      },
      symptom_patterns: analyzeSymptomPatterns(assessments),
      severity_trends: analyzeSeverityTrends(assessments),
      diagnostic_accuracy: analyzeDiagnosticAccuracy(assessments),
      outcome_distribution: analyzeOutcomeDistribution(assessments),
      temporal_patterns: analyzeTemporalPatterns(assessments),
      improvement_tracking: await analyzeImprovementTracking(userId, assessments)
    };

    return analytics;
  } catch (error) {
    logger.error('Error generating user diagnostic analytics:', error);
    throw error;
  }
}

function analyzeSymptomPatterns(assessments) {
  const symptomFrequency = {};
  const symptomCombinations = {};

  assessments.forEach(assessment => {
    const symptoms = assessment.initialSymptoms || [];
    
    // Track individual symptoms
    symptoms.forEach(symptom => {
      const normalizedSymptom = symptom.toLowerCase().trim();
      symptomFrequency[normalizedSymptom] = (symptomFrequency[normalizedSymptom] || 0) + 1;
    });

    // Track symptom combinations
    if (symptoms.length > 1) {
      const combination = symptoms.sort().join(' + ');
      symptomCombinations[combination] = (symptomCombinations[combination] || 0) + 1;
    }
  });

  return {
    most_frequent_symptoms: Object.entries(symptomFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([symptom, count]) => ({ symptom, frequency: count })),
    common_combinations: Object.entries(symptomCombinations)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([combination, count]) => ({ combination, frequency: count }))
  };
}

function analyzeSeverityTrends(assessments) {
  const severityByDate = assessments.map(a => ({
    date: a.createdAt,
    severity: a.severityLevel
  })).sort((a, b) => new Date(a.date) - new Date(b.date));

  const averageSeverity = severityByDate.reduce((sum, item) => sum + item.severity, 0) / severityByDate.length;

  return {
    average_severity: Math.round(averageSeverity * 10) / 10,
    severity_over_time: severityByDate,
    trend_direction: analyzeTrendDirection(severityByDate.map(s => s.severity)),
    highest_severity: Math.max(...severityByDate.map(s => s.severity)),
    lowest_severity: Math.min(...severityByDate.map(s => s.severity))
  };
}

function analyzeDiagnosticAccuracy(assessments) {
  const confidenceScores = assessments
    .filter(a => a.finalAnalysis?.confidence_score)
    .map(a => a.finalAnalysis.confidence_score);

  if (confidenceScores.length === 0) {
    return { message: 'No confidence scores available' };
  }

  return {
    average_confidence: Math.round((confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length) * 10) / 10,
    confidence_distribution: {
      high_confidence: confidenceScores.filter(s => s >= 80).length,
      medium_confidence: confidenceScores.filter(s => s >= 60 && s < 80).length,
      low_confidence: confidenceScores.filter(s => s < 60).length
    },
    accuracy_trend: analyzeTrendDirection(confidenceScores)
  };
}

function analyzeOutcomeDistribution(assessments) {
  const outcomes = {
    emergency: 0,
    critical: 0,
    high: 0,
    moderate: 0,
    low: 0
  };

  assessments.forEach(assessment => {
    const urgencyLevel = assessment.finalAnalysis?.urgency_assessment?.level;
    if (outcomes[urgencyLevel] !== undefined) {
      outcomes[urgencyLevel]++;
    }
  });

  return outcomes;
}

function analyzeTemporalPatterns(assessments) {
  const byHour = {};
  const byDay = {};
  const byMonth = {};

  assessments.forEach(assessment => {
    const date = new Date(assessment.createdAt);
    const hour = date.getHours();
    const day = date.toLocaleDateString('en-US', { weekday: 'long' });
    const month = date.toLocaleDateString('en-US', { month: 'long' });

    byHour[hour] = (byHour[hour] || 0) + 1;
    byDay[day] = (byDay[day] || 0) + 1;
    byMonth[month] = (byMonth[month] || 0) + 1;
  });

  return {
    peak_hour: Object.entries(byHour).sort(([,a], [,b]) => b - a)[0]?.[0] || null,
    most_active_day: Object.entries(byDay).sort(([,a], [,b]) => b - a)[0]?.[0] || null,
    seasonal_pattern: byMonth
  };
}

async function analyzeImprovementTracking(userId, assessments) {
  try {
    // Get treatment outcomes for these assessments
    const sessionIds = assessments.map(a => a.sessionId);
    const consultationLogs = await ConsultationLog.find({
      userId,
      conversationId: { $in: sessionIds }
    }).select('_id conversationId');

    const outcomes = await TreatmentOutcome.find({
      userId,
      consultationLogId: { $in: consultationLogs.map(c => c._id) }
    }).select('effectivenessScore improvementPercentage status consultationLogId');

    if (outcomes.length === 0) {
      return { message: 'No treatment outcomes available for improvement tracking' };
    }

    const averageEffectiveness = outcomes.reduce((sum, outcome) => sum + outcome.effectivenessScore, 0) / outcomes.length;
    const averageImprovement = outcomes.reduce((sum, outcome) => sum + outcome.improvementPercentage, 0) / outcomes.length;

    return {
      total_outcomes_tracked: outcomes.length,
      average_effectiveness_score: Math.round(averageEffectiveness),
      average_improvement_percentage: Math.round(averageImprovement),
      successful_treatments: outcomes.filter(o => o.effectivenessScore >= 70).length,
      treatment_success_rate: Math.round((outcomes.filter(o => o.effectivenessScore >= 70).length / outcomes.length) * 100)
    };
  } catch (error) {
    logger.error('Error analyzing improvement tracking:', error);
    return { message: 'Error analyzing improvement data' };
  }
}

function analyzeTrendDirection(values) {
  if (values.length < 2) return 'insufficient_data';

  const firstHalf = values.slice(0, Math.floor(values.length / 2));
  const secondHalf = values.slice(Math.floor(values.length / 2));

  const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;

  const difference = secondAvg - firstAvg;

  if (Math.abs(difference) < 0.5) return 'stable';
  return difference > 0 ? 'increasing' : 'decreasing';
}

// Middleware for diagnostic session validation
const validateDiagnosticSession = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    
    const questionnaire = await Questionnaire.findOne({
      sessionId,
      userId: req.user._id
    });

    if (!questionnaire) {
      return res.status(404).json({
        message: 'Diagnostic session not found'
      });
    }

    req.questionnaire = questionnaire;
    next();
  } catch (error) {
    logger.error('Diagnostic session validation error:', error);
    res.status(500).json({
      message: 'Session validation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// WebSocket handlers for real-time diagnostic features
const handleDiagnosticWebSocketEvents = (io) => {
  io.on('connection', (socket) => {
    
    // Handle diagnostic session progress updates
    socket.on('diagnostic-progress-update', async (data) => {
      try {
        const { sessionId, progress, currentQuestion } = data;
        
        // Broadcast progress to user's other devices
        socket.broadcast.to(`user-${data.userId}`).emit('diagnostic-progress-sync', {
          sessionId,
          progress,
          currentQuestion,
          timestamp: new Date()
        });
      } catch (error) {
        logger.error('WebSocket diagnostic progress update error:', error);
      }
    });

    // Handle urgent diagnostic flags
    socket.on('diagnostic-urgent-flag', async (data) => {
      try {
        const { sessionId, userId, flagType, message } = data;
        
        // Send urgent notification
        io.to(`user-${userId}`).emit('diagnostic-urgent-alert', {
          sessionId,
          flagType,
          message,
          timestamp: new Date(),
          recommendedAction: 'Consider seeking immediate medical attention'
        });
      } catch (error) {
        logger.error('WebSocket diagnostic urgent flag error:', error);
      }
    });

  });
};

// Export WebSocket handlers for use in main server
module.exports.handleDiagnosticWebSocketEvents = handleDiagnosticWebSocketEvents;
module.exports.validateDiagnosticSession = validateDiagnosticSession;

module.exports = router;

        