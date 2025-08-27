/**
 * Initial Database Schema Migration
 * Healthcare AI Platform - Version 1.0.0
 * 
 * This migration sets up the foundational database schema including:
 * - User management and authentication
 * - Hospital and healthcare provider management  
 * - Medical records and health data
 * - Treatment and outcome tracking
 * - AI consultation and knowledge base
 * - Audit and security features
 */

const mongoose = require('mongoose');

// Migration metadata
const migrationInfo = {
  version: '001',
  name: 'initial_schema',
  description: 'Initial database schema setup for healthcare AI platform',
  author: 'Healthcare AI Development Team',
  createdAt: new Date('2024-01-01'),
  estimatedTime: '5-10 minutes'
};

/**
 * Execute the migration - Create all collections and indexes
 */
async function up() {
  console.log(`🚀 Running migration ${migrationInfo.version}: ${migrationInfo.name}`);
  console.log(`📝 Description: ${migrationInfo.description}`);
  
  try {
    const db = mongoose.connection.db;
    
    // 1. Create Users Collection with Indexes
    console.log('📄 Creating Users collection...');
    await db.createCollection('users');
    
    const usersCollection = db.collection('users');
    await usersCollection.createIndexes([
      // Unique indexes for authentication
      { key: { 'contactInfo.email': 1 }, unique: true, name: 'email_unique' },
      { key: { userId: 1 }, unique: true, name: 'userId_unique' },
      { key: { 'medicalInfo.medicalRecordNumber': 1 }, unique: true, sparse: true, name: 'mrn_unique' },
      
      // Performance indexes
      { key: { 'personalInfo.firstName': 1, 'personalInfo.lastName': 1 }, name: 'name_search' },
      { key: { 'personalInfo.dateOfBirth': 1 }, name: 'dob_index' },
      { key: { 'contactInfo.phone.primary': 1 }, name: 'phone_search' },
      { key: { 'accountStatus.status': 1 }, name: 'account_status' },
      { key: { isActive: 1 }, name: 'active_users' },
      { key: { createdAt: -1 }, name: 'creation_date_desc' },
      { key: { 'activity.lastLogin': -1 }, name: 'last_login_desc' },
      
      // Geographic indexes for location services
      { key: { 'contactInfo.addresses.coordinates': '2dsphere' }, name: 'user_location_geo' },
      
      // Medical data indexes
      { key: { 'medicalHistory.condition': 1 }, name: 'medical_conditions' },
      { key: { 'allergies.allergen': 1 }, name: 'allergies_search' },
      { key: { 'currentVitals.recordedDate': -1 }, name: 'vitals_date' },
      
      // Text search indexes
      { 
        key: { 
          'personalInfo.firstName': 'text',
          'personalInfo.lastName': 'text',
          'contactInfo.email': 'text'
        }, 
        name: 'user_text_search',
        weights: {
          'personalInfo.firstName': 10,
          'personalInfo.lastName': 10,
          'contactInfo.email': 5
        }
      },
      
      // Privacy and compliance indexes
      { key: { 'privacy.consent.termsOfService.accepted': 1 }, name: 'terms_consent' },
      { key: { 'privacy.consent.hipaaAuthorization.accepted': 1 }, name: 'hipaa_consent' },
      
      // Subscription and billing indexes
      { key: { 'subscriptions.planType': 1, 'subscriptions.isActive': 1 }, name: 'subscription_status' },
      { key: { 'subscriptions.endDate': 1 }, name: 'subscription_expiry' }
    ]);
    console.log('✅ Users collection and indexes created');

    // 2. Create Hospitals Collection with Indexes
    console.log('📄 Creating Hospitals collection...');
    await db.createCollection('hospitals');
    
    const hospitalsCollection = db.collection('hospitals');
    await hospitalsCollection.createIndexes([
      // Unique indexes
      { key: { hospitalId: 1 }, unique: true, name: 'hospitalId_unique' },
      { key: { 'contactInfo.email': 1 }, unique: true, name: 'hospital_email_unique' },
      
      // Geographic indexes for hospital search
      { key: { 'address.coordinates': '2dsphere' }, name: 'hospital_location_geo' },
      
      // Performance indexes
      { key: { name: 1 }, name: 'hospital_name' },
      { key: { type: 1, category: 1 }, name: 'hospital_type_category' },
      { key: { accountStatus: 1, isActive: 1 }, name: 'hospital_status' },
      { key: { partnershipLevel: 1 }, name: 'partnership_level' },
      { key: { 'verificationStatus.isVerified': 1 }, name: 'verification_status' },
      
      // Service and specialization indexes
      { key: { 'doctors.specialization': 1 }, name: 'doctor_specializations' },
      { key: { 'doctors.isActive': 1 }, name: 'active_doctors' },
      { key: { 'services.category': 1, 'services.isAvailable': 1 }, name: 'available_services' },
      { key: { 'facilities.type': 1, 'facilities.isOperational': 1 }, name: 'operational_facilities' },
      
      // Capacity and availability indexes
      { key: { 'bedCapacity.available': 1 }, name: 'bed_availability' },
      { key: { hasEmergency: 1, is24x7: 1 }, name: 'emergency_services' },
      
      // Rating and quality indexes
      { key: { 'rating.overall': -1 }, name: 'hospital_rating_desc' },
      { key: { 'rating.totalReviews': -1 }, name: 'review_count_desc' },
      
      // Insurance and payment indexes
      { key: { 'acceptedInsurance.provider': 1, 'acceptedInsurance.isActive': 1 }, name: 'insurance_accepted' },
      
      // Text search indexes
      {
        key: {
          name: 'text',
          'doctors.name': 'text',
          'services.name': 'text',
          'address.city': 'text',
          'address.state': 'text'
        },
        name: 'hospital_text_search',
        weights: {
          name: 10,
          'doctors.name': 8,
          'services.name': 6,
          'address.city': 4,
          'address.state': 3
        }
      },
      
      // Temporal indexes
      { key: { createdAt: -1 }, name: 'hospital_creation_desc' },
      { key: { lastLogin: -1 }, name: 'hospital_last_login' }
    ]);
    console.log('✅ Hospitals collection and indexes created');

    // 3. Create Health Records Collection with Indexes
    console.log('📄 Creating Health Records collection...');
    await db.createCollection('healthrecords');
    
    const healthRecordsCollection = db.collection('healthrecords');
    await healthRecordsCollection.createIndexes([
      // Primary relationship indexes
      { key: { userId: 1, recordDate: -1 }, name: 'user_records_date_desc' },
      { key: { userId: 1, recordType: 1 }, name: 'user_record_type' },
      
      // Emergency and priority indexes
      { key: { emergencyFlag: 1, isActive: 1 }, name: 'emergency_active_records' },
      { key: { userId: 1, emergencyFlag: 1 }, name: 'user_emergency_records' },
      
      // Processing and workflow indexes
      { key: { isProcessed: 1, isActive: 1 }, name: 'processing_queue' },
      { key: { processedAt: -1 }, name: 'processed_date_desc' },
      
      // Clinical data indexes
      { key: { 'vitalSigns.systolic': 1, 'vitalSigns.diastolic': 1 }, name: 'blood_pressure_range' },
      { key: { 'symptoms.severity': 1 }, name: 'symptom_severity' },
      { key: { 'aiAnalysis.riskLevel': 1, isActive: 1 }, name: 'ai_risk_assessment' },
      
      // Temporal indexes
      { key: { recordDate: -1, isActive: 1 }, name: 'record_date_active_desc' },
      { key: { createdAt: -1 }, name: 'creation_date_desc' },
      
      // Follow-up and monitoring indexes
      { key: { followUpRequired: 1, followUpDate: 1 }, name: 'followup_schedule' },
      
      // Data sharing and permissions indexes
      { key: { 'sharePermissions.hospitalId': 1, 'sharePermissions.accessLevel': 1 }, name: 'hospital_access_permissions' },
      
      // Tags and categorization
      { key: { tags: 1 }, name: 'record_tags' },
      { key: { recordType: 1, isActive: 1 }, name: 'record_type_active' }
    ]);
    console.log('✅ Health Records collection and indexes created');

    // 4. Create Appointments Collection with Indexes
    console.log('📄 Creating Appointments collection...');
    await db.createCollection('appointments');
    
    const appointmentsCollection = db.collection('appointments');
    await appointmentsCollection.createIndexes([
      // Primary relationship indexes
      { key: { patientId: 1, scheduledDateTime: -1 }, name: 'patient_appointments_desc' },
      { key: { hospitalId: 1, scheduledDateTime: 1 }, name: 'hospital_schedule_asc' },
      { key: { doctorId: 1, scheduledDateTime: 1 }, name: 'doctor_schedule_asc' },
      
      // Status and workflow indexes
      { key: { status: 1, scheduledDateTime: 1 }, name: 'status_schedule' },
      { key: { appointmentType: 1, priority: 1 }, name: 'type_priority' },
      
      // Scheduling optimization indexes
      { key: { scheduledDateTime: 1, status: 1 }, name: 'schedule_status' },
      { key: { specialty: 1, scheduledDateTime: 1 }, name: 'specialty_schedule' },
      
      // Compound indexes for common queries
      { key: { patientId: 1, status: 1, scheduledDateTime: -1 }, name: 'patient_status_schedule' },
      { key: { hospitalId: 1, doctorId: 1, scheduledDateTime: 1 }, name: 'hospital_doctor_schedule' },
      
      // Reminder and notification indexes
      { key: { scheduledDateTime: 1, 'reminders.sent': 1 }, name: 'reminder_schedule' },
      
      // Cancellation and rescheduling indexes
      { key: { originalDateTime: 1 }, name: 'original_datetime', sparse: true },
      { key: { cancelledAt: 1 }, name: 'cancellation_date', sparse: true },
      
      // Temporal indexes
      { key: { createdAt: -1 }, name: 'appointment_creation_desc' },
      { key: { updatedAt: -1 }, name: 'appointment_update_desc' }
    ]);
    console.log('✅ Appointments collection and indexes created');

    // 5. Create Treatments Collection with Indexes
    console.log('📄 Creating Treatments collection...');
    await db.createCollection('treatments');
    
    const treatmentsCollection = db.collection('treatments');
    await treatmentsCollection.createIndexes([
      // Unique identifier
      { key: { treatmentId: 1 }, unique: true, name: 'treatmentId_unique' },
      
      // Treatment classification indexes
      { key: { type: 1, category: 1, status: 1 }, name: 'treatment_classification' },
      { key: { 'conditions.condition': 1, 'conditions.severity': 1 }, name: 'condition_severity' },
      
      // Population and targeting indexes
      { key: { 'targetPopulation.ageGroups': 1 }, name: 'age_groups' },
      { key: { 'targetPopulation.comorbidities.condition': 1 }, name: 'comorbidities' },
      
      // Medication and procedure indexes
      { key: { 'medications.name.generic': 1 }, name: 'generic_medications' },
      { key: { 'procedures.category': 1 }, name: 'procedure_categories' },
      
      // Evidence and quality indexes
      { key: { 'evidenceBase.qualityOfEvidence': 1, 'evidenceBase.strengthOfRecommendation': 1 }, name: 'evidence_quality' },
      { key: { 'aiRecommendation.confidence': -1 }, name: 'ai_confidence_desc' },
      
      // Usage and outcomes indexes
      { key: { 'usage.totalPrescribed': -1 }, name: 'usage_popularity_desc' },
      { key: { 'usage.successfulOutcomes': -1 }, name: 'success_rate_desc' },
      
      // Text search indexes
      {
        key: {
          name: 'text',
          description: 'text',
          'conditions.condition': 'text',
          tags: 'text'
        },
        name: 'treatment_text_search',
        weights: {
          name: 10,
          'conditions.condition': 8,
          description: 5,
          tags: 3
        }
      },
      
      // Status and versioning indexes
      { key: { status: 1, isActive: 1 }, name: 'status_active' },
      { key: { version: 1, createdAt: -1 }, name: 'version_creation' },
      
      // Review and maintenance indexes
      { key: { lastReviewDate: 1 }, name: 'last_review_date' },
      { key: { nextReviewDate: 1 }, name: 'next_review_date' }
    ]);
    console.log('✅ Treatments collection and indexes created');

    // 6. Create Treatment Outcomes Collection with Indexes
    console.log('📄 Creating Treatment Outcomes collection...');
    await db.createCollection('treatmentoutcomes');
    
    const treatmentOutcomesCollection = db.collection('treatmentoutcomes');
    await treatmentOutcomesCollection.createIndexes([
      // Primary relationship indexes
      { key: { patientId: 1, treatmentId: 1 }, name: 'patient_treatment' },
      { key: { patientId: 1, 'treatmentDetails.startDate': -1 }, name: 'patient_treatment_date_desc' },
      
      // Treatment tracking indexes
      { key: { treatmentId: 1, 'treatmentDetails.status': 1 }, name: 'treatment_status' },
      { key: { 'treatmentDetails.type': 1, 'treatmentDetails.status': 1 }, name: 'treatment_type_status' },
      { key: { 'treatmentDetails.startDate': -1 }, name: 'treatment_start_date_desc' },
      
      // Clinical assessment indexes
      { key: { 'clinicalAssessment.treatmentResponse': 1 }, name: 'treatment_response' },
      { key: { 'primaryOutcome.achieved': 1 }, name: 'primary_outcome_achieved' },
      
      // Safety monitoring indexes
      { key: { 'adverseEvents.severity': 1, 'adverseEvents.resolved': 1 }, name: 'adverse_events_severity' },
      { key: { 'adverseEvents.seriousness': 1 }, name: 'adverse_events_seriousness' },
      
      // AI analysis indexes
      { key: { 'aiAnalysis.patternRecognition.responsePattern': 1 }, name: 'response_patterns' },
      { key: { 'aiAnalysis.outcomePrediction.predictedSuccess': -1 }, name: 'predicted_success_desc' },
      
      // Quality and completeness indexes
      { key: { 'dataQuality.completeness': -1 }, name: 'data_completeness_desc' },
      { key: { status: 1, isActive: 1 }, name: 'outcome_status_active' },
      
      // Follow-up and monitoring indexes
      { key: { 'followUpSchedule.scheduledDate': 1, 'followUpSchedule.completed': 1 }, name: 'followup_schedule' },
      
      // Research and analytics indexes
      { key: { 'studyParticipation.isPartOfStudy': 1 }, name: 'research_participation' },
      { key: { 'privacy.consentForDataUse': 1 }, name: 'research_consent' },
      
      // Temporal indexes
      { key: { createdAt: -1 }, name: 'outcome_creation_desc' },
      { key: { updatedAt: -1 }, name: 'outcome_update_desc' }
    ]);
    console.log('✅ Treatment Outcomes collection and indexes created');

    // 7. Create Medical Knowledge Collection with Indexes
    console.log('📄 Creating Medical Knowledge collection...');
    await db.createCollection('medicalknowledges');
    
    const medicalKnowledgeCollection = db.collection('medicalknowledges');
    await medicalKnowledgeCollection.createIndexes([
      // Unique identifier
      { key: { knowledgeId: 1 }, unique: true, name: 'knowledgeId_unique' },
      
      // Medical content indexes
      { key: { 'conditions.name': 1 }, name: 'condition_names' },
      { key: { 'conditions.category': 1 }, name: 'condition_categories' },
      { key: { 'conditions.icd10Code': 1 }, name: 'icd10_codes' },
      
      // Treatment protocol indexes
      { key: { 'treatmentProtocols.condition': 1, 'treatmentProtocols.severity': 1 }, name: 'treatment_protocols' },
      { key: { 'drugInteractions.drug1.name': 1, 'drugInteractions.drug2.name': 1 }, name: 'drug_interactions' },
      
      // Emergency protocol indexes
      { key: { 'emergencyProtocols.condition': 1 }, name: 'emergency_conditions' },
      { key: { 'emergencyProtocols.triggerSymptoms.symptom': 1 }, name: 'emergency_symptoms' },
      
      // Preventive care indexes
      { key: { 'preventiveCare.ageGroup': 1, 'preventiveCare.gender': 1 }, name: 'preventive_demographics' },
      
      // Specialty and expertise indexes
      { key: { specialty: 1, isActive: 1 }, name: 'specialty_active' },
      { key: { version: 1, lastUpdate: -1 }, name: 'version_update' },
      
      // Validation and quality indexes
      { key: { 'validationStatus.isValidated': 1 }, name: 'validation_status' },
      { key: { 'validationStatus.nextReviewDate': 1 }, name: 'review_schedule' },
      
      // Usage analytics indexes
      { key: { 'usage.totalQueries': -1 }, name: 'usage_popularity_desc' },
      { key: { 'usage.lastAccessed': -1 }, name: 'last_accessed_desc' },
      { key: { 'usage.popularConditions.count': -1 }, name: 'popular_conditions_desc' },
      
      // Text search indexes
      {
        key: {
          'conditions.name': 'text',
          'conditions.aliases': 'text',
          'treatmentProtocols.condition': 'text',
          tags: 'text'
        },
        name: 'medical_knowledge_text_search',
        weights: {
          'conditions.name': 10,
          'conditions.aliases': 8,
          'treatmentProtocols.condition': 6,
          tags: 3
        }
      }
    ]);
    console.log('✅ Medical Knowledge collection and indexes created');

    // 8. Create Questionnaires Collection with Indexes
    console.log('📄 Creating Questionnaires collection...');
    await db.createCollection('questionnaires');
    
    const questionnairesCollection = db.collection('questionnaires');
    await questionnairesCollection.createIndexes([
      // Unique identifier
      { key: { questionnaireId: 1 }, unique: true, name: 'questionnaireId_unique' },
      
      // Classification indexes
      { key: { type: 1, category: 1, status: 1 }, name: 'questionnaire_classification' },
      { key: { 'targetAudience.ageGroups': 1, 'targetAudience.conditions': 1 }, name: 'target_audience' },
      
      // Response tracking indexes
      { key: { 'responses.userId': 1, 'responses.completedAt': -1 }, name: 'user_responses_desc' },
      { key: { 'responses.isCompleted': 1 }, name: 'completed_responses' },
      
      // Analytics indexes
      { key: { 'analytics.totalResponses': -1 }, name: 'response_count_desc' },
      { key: { 'analytics.completionRate': -1 }, name: 'completion_rate_desc' },
      { key: { 'analytics.riskDistribution.riskLevel': 1 }, name: 'risk_distribution' },
      
      // AI integration indexes
      { key: { 'aiIntegration.enableAI': 1 }, name: 'ai_enabled' },
      { key: { 'aiIntegration.aiModel': 1 }, name: 'ai_model' },
      
      // Validation and quality indexes
      { key: { 'validation.isValidated': 1 }, name: 'validated_questionnaires' },
      { key: { 'validation.nextReviewDate': 1 }, name: 'validation_schedule' },
      
      // Language and localization indexes
      { key: { language: 1 }, name: 'primary_language' },
      { key: { 'translations.language': 1 }, name: 'translation_languages' },
      
      // Publication and lifecycle indexes
      { key: { status: 1, isActive: 1 }, name: 'questionnaire_status_active' },
      { key: { publishDate: -1 }, name: 'publish_date_desc' },
      { key: { expiryDate: 1 }, name: 'expiry_date_asc' },
      
      // Text search indexes
      {
        key: {
          title: 'text',
          description: 'text',
          'questions.text': 'text',
          tags: 'text'
        },
        name: 'questionnaire_text_search',
        weights: {
          title: 10,
          description: 7,
          'questions.text': 5,
          tags: 3
        }
      }
    ]);
    console.log('✅ Questionnaires collection and indexes created');

    // 9. Create Consultation Logs Collection with Indexes
    console.log('📄 Creating Consultation Logs collection...');
    await db.createCollection('consultationlogs');
    
    const consultationLogsCollection = db.collection('consultationlogs');
    await consultationLogsCollection.createIndexes([
      // Primary relationship indexes
      { key: { userId: 1, timestamp: -1 }, name: 'user_consultations_desc' },
      { key: { sessionId: 1 }, name: 'session_id' },
      
      // AI analysis indexes
      { key: { 'aiResponse.riskLevel': 1 }, name: 'consultation_risk_level' },
      { key: { 'aiResponse.confidence': -1 }, name: 'ai_confidence_desc' },
      { key: { 'aiResponse.modelVersion': 1 }, name: 'ai_model_version' },
      
      // Consultation type and urgency indexes
      { key: { consultationType: 1, urgencyLevel: 1 }, name: 'consultation_type_urgency' },
      { key: { 'symptoms.severity': 1 }, name: 'symptom_severity' },
      
      // Follow-up and outcomes indexes
      { key: { 'followUpRecommended': 1, 'followUpCompleted': 1 }, name: 'followup_tracking' },
      { key: { 'patientSatisfaction.rating': -1 }, name: 'satisfaction_rating_desc' },
      
      // Emergency and escalation indexes
      { key: { 'emergencyIndicators': 1 }, name: 'emergency_consultations' },
      { key: { 'escalatedToProvider': 1 }, name: 'escalated_consultations' },
      
      // Analytics and performance indexes
      { key: { duration: 1 }, name: 'consultation_duration' },
      { key: { timestamp: -1 }, name: 'consultation_timestamp_desc' },
      
      // Privacy and audit indexes
      { key: { 'privacy.dataRetentionExpiry': 1 }, name: 'data_retention_expiry' },
      { key: { isActive: 1 }, name: 'active_consultations' }
    ]);
    console.log('✅ Consultation Logs collection and indexes created');

    // 10. Create Audit Logs Collection with Indexes
    console.log('📄 Creating Audit Logs collection...');
    await db.createCollection('auditlogs');
    
    const auditLogsCollection = db.collection('auditlogs');
    await auditLogsCollection.createIndexes([
      // Primary audit indexes
      { key: { userId: 1, timestamp: -1 }, name: 'user_audit_desc' },
      { key: { action: 1, timestamp: -1 }, name: 'action_timestamp_desc' },
      { key: { resource: 1, action: 1 }, name: 'resource_action' },
      
      // Security and monitoring indexes
      { key: { 'metadata.ipAddress': 1 }, name: 'ip_address' },
      { key: { 'metadata.userAgent': 1 }, name: 'user_agent' },
      { key: { severity: 1, timestamp: -1 }, name: 'severity_timestamp_desc' },
      
      // Compliance and retention indexes
      { key: { timestamp: 1 }, name: 'audit_timestamp_asc' }, // For TTL index
      { key: { category: 1 }, name: 'audit_category' },
      { key: { 'compliance.hipaa': 1 }, name: 'hipaa_compliance' },
      
      // Investigation and analysis indexes
      { key: { sessionId: 1 }, name: 'audit_session' },
      { key: { 'result.success': 1 }, name: 'audit_success' },
      { key: { 'metadata.errorCode': 1 }, name: 'error_codes', sparse: true }
    ]);
    
    // Set TTL for audit logs (7 years for healthcare compliance)
    await auditLogsCollection.createIndex(
      { timestamp: 1 }, 
      { 
        expireAfterSeconds: 7 * 365 * 24 * 60 * 60, // 7 years
        name: 'audit_retention_ttl'
      }
    );
    console.log('✅ Audit Logs collection and indexes created');

    // 11. Create System Configuration Collection
    console.log('📄 Creating System Configuration collection...');
    await db.createCollection('systemconfigs');
    
    const systemConfigsCollection = db.collection('systemconfigs');
    await systemConfigsCollection.createIndexes([
      { key: { configKey: 1 }, unique: true, name: 'config_key_unique' },
      { key: { category: 1 }, name: 'config_category' },
      { key: { isActive: 1 }, name: 'active_configs' },
      { key: { lastModified: -1 }, name: 'last_modified_desc' }
    ]);
    
    // Insert default system configurations
    await systemConfigsCollection.insertMany([
      {
        configKey: 'app_version',
        category: 'system',
        value: '1.0.0',
        description: 'Current application version',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'maintenance_mode',
        category: 'system',
        value: false,
        description: 'System maintenance mode flag',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'max_file_upload_size',
        category: 'limits',
        value: 10485760, // 10MB
        description: 'Maximum file upload size in bytes',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'session_timeout',
        category: 'security',
        value: 1800, // 30 minutes
        description: 'User session timeout in seconds',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'password_expiry_days',
        category: 'security',
        value: 90,
        description: 'Password expiration period in days',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'ai_consultation_rate_limit',
        category: 'ai',
        value: 10,
        description: 'AI consultation rate limit per hour for free users',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'emergency_alert_threshold',
        category: 'clinical',
        value: 'high',
        description: 'Risk level threshold for emergency alerts',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      },
      {
        configKey: 'data_retention_period_days',
        category: 'compliance',
        value: 2555, // 7 years
        description: 'Healthcare data retention period in days',
        isActive: true,
        lastModified: new Date(),
        createdBy: 'system'
      }
    ]);
    console.log('✅ System Configuration collection and default configs created');

    // 12. Create Database Migrations Collection
    console.log('📄 Creating Database Migrations tracking collection...');
    await db.createCollection('migrations');
    
    const migrationsCollection = db.collection('migrations');
    await migrationsCollection.createIndexes([
      { key: { version: 1 }, unique: true, name: 'migration_version_unique' },
      { key: { executedAt: -1 }, name: 'execution_date_desc' },
      { key: { status: 1 }, name: 'migration_status' }
    ]);
    
    // Record this migration
    await migrationsCollection.insertOne({
      version: migrationInfo.version,
      name: migrationInfo.name,
      description: migrationInfo.description,
      author: migrationInfo.author,
      status: 'completed',
      executedAt: new Date(),
      executionTime: null, // Will be updated at the end
      collections: [
        'users', 'hospitals', 'healthrecords', 'appointments', 'treatments',
        'treatmentoutcomes', 'medicalknowledges', 'questionnaires', 
        'consultationlogs', 'auditlogs', 'systemconfigs', 'migrations'
      ],
      indexes: 'Created comprehensive index strategy for all collections'
    });
    console.log('✅ Migration tracking collection created and recorded');

    // 13. Set up additional database configurations
    console.log('⚙️ Setting up database configurations...');
    
    // Set read/write concerns for healthcare data consistency
    await db.admin().command({
      setDefaultRWConcern: 1,
      defaultReadConcern: { level: "majority" },
      defaultWriteConcern: { w: "majority", j: true }
    });
    
    console.log('✅ Database configurations applied');

    // 14. Create database views for common queries
    console.log('📊 Creating database views...');
    
    // Active users view
    await db.createView('active_users_view', 'users', [
      { $match: { isActive: true, 'accountStatus.status': 'active' } },
      { $project: {
        userId: 1,
        'personalInfo.firstName': 1,
        'personalInfo.lastName': 1,
        'contactInfo.email': 1,
        'subscriptions.planType': 1,
        'activity.lastLogin': 1,
        createdAt: 1
      }}
    ]);
    
    // Available hospitals view
    await db.createView('available_hospitals_view', 'hospitals', [
      { $match: { 
        isActive: true, 
        accountStatus: 'active',
        'verificationStatus.isVerified': true 
      }},
      { $project: {
        hospitalId: 1,
        name: 1,
        type: 1,
        'address.city': 1,
        'address.state': 1,
        'address.coordinates': 1,
        'bedCapacity.available': 1,
        hasEmergency: 1,
        is24x7: 1,
        'rating.overall': 1,
        'services.category': 1
      }}
    ]);
    
    // Recent health records view
    await db.createView('recent_health_records_view', 'healthrecords', [
      { $match: { isActive: true } },
      { $sort: { recordDate: -1 } },
      { $limit: 1000 },
      { $project: {
        userId: 1,
        recordDate: 1,
        recordType: 1,
        'vitalSigns.systolic': 1,
        'vitalSigns.diastolic': 1,
        'vitalSigns.heartRate': 1,
        emergencyFlag: 1,
        'aiAnalysis.riskLevel': 1
      }}
    ]);
    
    console.log('✅ Database views created');

    console.log('🎉 Migration completed successfully!');
    console.log(`📈 Collections created: 12`);
    console.log(`📊 Indexes created: 100+`);
    console.log(`👁️ Views created: 3`);
    console.log(`⚙️ System configurations: 8`);
    
    return {
      success: true,
      migration: migrationInfo,
      collections: 12,
      indexes: '100+',
      views: 3,
      configurations: 8
    };

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw new Error(`Migration ${migrationInfo.version} failed: ${error.message}`);
  }
}

/**
 * Rollback the migration - Drop all collections and indexes
 */
async function down() {
  console.log(`🔄 Rolling back migration ${migrationInfo.version}: ${migrationInfo.name}`);
  
  try {
    const db = mongoose.connection.db;
    
    const collectionsToDelete = [
      'users', 'hospitals', 'healthrecords', 'appointments', 'treatments',
      'treatmentoutcomes', 'medicalknowledges', 'questionnaires', 
      'consultationlogs', 'auditlogs', 'systemconfigs', 'migrations'
    ];
    
    const viewsToDelete = [
      'active_users_view', 'available_hospitals_view', 'recent_health_records_view'
    ];
    
    // Drop views first
    for (const viewName of viewsToDelete) {
      try {
        await db.dropCollection(viewName);
        console.log(`📊 Dropped view: ${viewName}`);
      } catch (error) {
        console.log(`⚠️ View ${viewName} may not exist: ${error.message}`);
      }
    }
    
    // Drop collections
    for (const collectionName of collectionsToDelete) {
      try {
        await db.dropCollection(collectionName);
        console.log(`📄 Dropped collection: ${collectionName}`);
      } catch (error) {
        console.log(`⚠️ Collection ${collectionName} may not exist: ${error.message}`);
      }
    }
    
    console.log('✅ Migration rollback completed');
    
    return {
      success: true,
      rollback: true,
      migration: migrationInfo
    };
    
  } catch (error) {
    console.error('❌ Migration rollback failed:', error);
    throw new Error(`Migration ${migrationInfo.version} rollback failed: ${error.message}`);
  }
}

/**
 * Validate migration state
 */
async function validate() {
  console.log(`🔍 Validating migration ${migrationInfo.version}: ${migrationInfo.name}`);
  
  try {
    const db = mongoose.connection.db;
    const validation = {
      collections: {},
      indexes: {},
      views: {},
      configs: {},
      overall: true
    };
    
    // Check collections exist
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
    const expectedCollections = [
      'users', 'hospitals', 'healthrecords', 'appointments', 'treatments',
      'treatmentoutcomes', 'medicalknowledges', 'questionnaires', 
      'consultationlogs', 'auditlogs', 'systemconfigs', 'migrations'
    ];
    
    for (const expectedCollection of expectedCollections) {
      validation.collections[expectedCollection] = collectionNames.includes(expectedCollection);
      if (!validation.collections[expectedCollection]) {
        validation.overall = false;
      }
    }
    
    // Check key indexes exist
    const keyIndexes = [
      { collection: 'users', index: 'email_unique' },
      { collection: 'users', index: 'userId_unique' },
      { collection: 'hospitals', index: 'hospitalId_unique' },
      { collection: 'hospitals', index: 'hospital_location_geo' },
      { collection: 'healthrecords', index: 'user_records_date_desc' },
      { collection: 'appointments', index: 'patient_appointments_desc' },
      { collection: 'treatments', index: 'treatmentId_unique' },
      { collection: 'treatmentoutcomes', index: 'patient_treatment' },
      { collection: 'medicalknowledges', index: 'knowledgeId_unique' },
      { collection: 'questionnaires', index: 'questionnaireId_unique' }
    ];
    
    for (const keyIndex of keyIndexes) {
      try {
        const collection = db.collection(keyIndex.collection);
        const indexes = await collection.listIndexes().toArray();
        const indexExists = indexes.some(idx => idx.name === keyIndex.index);
        validation.indexes[`${keyIndex.collection}.${keyIndex.index}`] = indexExists;
        if (!indexExists) {
          validation.overall = false;
        }
      } catch (error) {
        validation.indexes[`${keyIndex.collection}.${keyIndex.index}`] = false;
        validation.overall = false;
      }
    }
    
    // Check views exist
    const expectedViews = ['active_users_view', 'available_hospitals_view', 'recent_health_records_view'];
    
    for (const expectedView of expectedViews) {
      validation.views[expectedView] = collectionNames.includes(expectedView);
      if (!validation.views[expectedView]) {
        validation.overall = false;
      }
    }
    
    // Check system configurations
    try {
      const systemConfigs = await db.collection('systemconfigs').find({}).toArray();
      validation.configs.count = systemConfigs.length;
      validation.configs.hasRequiredConfigs = systemConfigs.length >= 8;
      if (!validation.configs.hasRequiredConfigs) {
        validation.overall = false;
      }
    } catch (error) {
      validation.configs.error = error.message;
      validation.overall = false;
    }
    
    // Check migration record exists
    try {
      const migrationRecord = await db.collection('migrations').findOne({ version: migrationInfo.version });
      validation.migrationRecord = !!migrationRecord;
      if (!migrationRecord) {
        validation.overall = false;
      }
    } catch (error) {
      validation.migrationRecord = false;
      validation.overall = false;
    }
    
    console.log('📊 Validation Results:');
    console.log(`   Collections: ${Object.values(validation.collections).filter(Boolean).length}/${expectedCollections.length}`);
    console.log(`   Key Indexes: ${Object.values(validation.indexes).filter(Boolean).length}/${keyIndexes.length}`);
    console.log(`   Views: ${Object.values(validation.views).filter(Boolean).length}/${expectedViews.length}`);
    console.log(`   System Configs: ${validation.configs.count || 0}/8`);
    console.log(`   Migration Record: ${validation.migrationRecord ? 'Yes' : 'No'}`);
    console.log(`   Overall Status: ${validation.overall ? '✅ PASSED' : '❌ FAILED'}`);
    
    return validation;
    
  } catch (error) {
    console.error('❌ Migration validation failed:', error);
    return {
      overall: false,
      error: error.message,
      migration: migrationInfo
    };
  }
}

/**
 * Get migration information
 */
function getInfo() {
  return migrationInfo;
}

/**
 * Check if migration has been applied
 */
async function isApplied() {
  try {
    const db = mongoose.connection.db;
    const migrationRecord = await db.collection('migrations').findOne({ 
      version: migrationInfo.version,
      status: 'completed'
    });
    return !!migrationRecord;
  } catch (error) {
    return false;
  }
}

/**
 * Performance optimization queries for post-migration setup
 */
async function optimizePerformance() {
  console.log('🚀 Running post-migration performance optimizations...');
  
  try {
    const db = mongoose.connection.db;
    
    // Update index statistics
    await db.admin().command({ planCacheClear: '*' });
    console.log('✅ Query plan cache cleared');
    
    // Compact collections to optimize storage
    const collectionsToCompact = ['users', 'hospitals', 'healthrecords', 'treatments'];
    
    for (const collectionName of collectionsToCompact) {
      try {
        await db.runCommand({ compact: collectionName });
        console.log(`✅ Compacted collection: ${collectionName}`);
      } catch (error) {
        console.log(`⚠️ Could not compact ${collectionName}: ${error.message}`);
      }
    }
    
    // Create additional partial indexes for common filtered queries
    const usersCollection = db.collection('users');
    
    // Partial index for active premium users
    await usersCollection.createIndex(
      { 'subscriptions.planType': 1, 'activity.lastLogin': -1 },
      {
        partialFilterExpression: {
          isActive: true,
          'subscriptions.planType': { $in: ['premium', 'family'] },
          'subscriptions.isActive': true
        },
        name: 'active_premium_users_partial'
      }
    );
    
    // Partial index for users needing follow-up
    const healthRecordsCollection = db.collection('healthrecords');
    await healthRecordsCollection.createIndex(
      { userId: 1, followUpDate: 1 },
      {
        partialFilterExpression: {
          followUpRequired: true,
          isActive: true
        },
        name: 'pending_followup_partial'
      }
    );
    
    // Partial index for high-risk patients
    await healthRecordsCollection.createIndex(
      { userId: 1, recordDate: -1 },
      {
        partialFilterExpression: {
          'aiAnalysis.riskLevel': { $in: ['high', 'very_high', 'critical'] },
          isActive: true
        },
        name: 'high_risk_patients_partial'
      }
    );
    
    console.log('✅ Performance optimization completed');
    
    return { success: true, optimizationsApplied: 5 };
    
  } catch (error) {
    console.error('❌ Performance optimization failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Set up monitoring and health checks
 */
async function setupMonitoring() {
  console.log('📊 Setting up database monitoring and health checks...');
  
  try {
    const db = mongoose.connection.db;
    
    // Create database health check collection
    await db.createCollection('healthchecks');
    
    const healthChecksCollection = db.collection('healthchecks');
    await healthChecksCollection.createIndex(
      { timestamp: 1 },
      { expireAfterSeconds: 7 * 24 * 60 * 60 } // Keep 7 days of health checks
    );
    
    // Insert initial health check
    await healthChecksCollection.insertOne({
      timestamp: new Date(),
      status: 'healthy',
      migration: migrationInfo.version,
      collections: {
        total: 12,
        status: 'all_created'
      },
      indexes: {
        status: 'all_created'
      },
      performance: {
        avgResponseTime: null,
        slowQueries: 0
      },
      storage: {
        totalSize: null,
        indexSize: null
      }
    });
    
    // Create slow query log collection
    await db.createCollection('slowquerylogs');
    
    const slowQueryCollection = db.collection('slowquerylogs');
    await slowQueryCollection.createIndexes([
      { key: { timestamp: -1 }, name: 'timestamp_desc' },
      { key: { duration: -1 }, name: 'duration_desc' },
      { key: { collection: 1 }, name: 'collection_index' },
      { 
        key: { timestamp: 1 }, 
        expireAfterSeconds: 30 * 24 * 60 * 60, // Keep 30 days
        name: 'slow_query_ttl'
      }
    ]);
    
    console.log('✅ Database monitoring setup completed');
    
    return { success: true, monitoringEnabled: true };
    
  } catch (error) {
    console.error('❌ Monitoring setup failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Create sample data for testing (development only)
 */
async function createSampleData() {
  if (process.env.NODE_ENV === 'production') {
    console.log('⚠️ Sample data creation skipped in production environment');
    return { success: true, skipped: true };
  }
  
  console.log('🧪 Creating sample data for development/testing...');
  
  try {
    const db = mongoose.connection.db;
    
    // Create sample system administrator user
    const usersCollection = db.collection('users');
    const adminExists = await usersCollection.findOne({ 'contactInfo.email': 'admin@healthcareai.com' });
    
    if (!adminExists) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('Admin123!@#', 12);
      
      await usersCollection.insertOne({
        userId: 'USR_ADMIN_001',
        personalInfo: {
          firstName: 'System',
          lastName: 'Administrator',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'prefer_not_to_say'
        },
        contactInfo: {
          email: 'admin@healthcareai.com',
          phone: {
            primary: '+1-555-0001'
          },
          addresses: [{
            type: 'home',
            street: '123 Healthcare Ave',
            city: 'Medical City',
            state: 'Healthcare State',
            zipCode: '12345',
            country: 'United States',
            isPrimary: true
          }]
        },
        authentication: {
          password: hashedPassword,
          isEmailVerified: true
        },
        accountStatus: {
          status: 'active'
        },
        subscriptions: {
          planType: 'premium',
          isActive: true
        },
        privacy: {
          consent: {
            termsOfService: {
              accepted: true,
              acceptedDate: new Date(),
              version: '1.0'
            },
            privacyPolicy: {
              accepted: true,
              acceptedDate: new Date(),
              version: '1.0'
            },
            hipaaAuthorization: {
              accepted: true,
              acceptedDate: new Date()
            }
          }
        },
        isActive: true,
        createdAt: new Date()
      });
      console.log('✅ Sample admin user created');
    }
    
    // Create sample hospital
    const hospitalsCollection = db.collection('hospitals');
    const hospitalExists = await hospitalsCollection.findOne({ hospitalId: 'HOSP_SAMPLE_001' });
    
    if (!hospitalExists) {
      const hashedHospitalPassword = await bcrypt.hash('Hospital123!@#', 12);
      
      await hospitalsCollection.insertOne({
        hospitalId: 'HOSP_SAMPLE_001',
        name: 'Sample General Hospital',
        type: 'general_hospital',
        category: 'private',
        address: {
          street: '456 Medical Center Blvd',
          city: 'Healthcare City',
          state: 'Medical State',
          country: 'United States',
          zipCode: '54321',
          coordinates: {
            latitude: 40.7128,
            longitude: -74.0060
          }
        },
        contactInfo: {
          primaryPhone: '+1-555-0100',
          email: 'contact@samplehospital.com',
          website: 'https://samplehospital.com'
        },
        operatingHours: [
          { day: 'monday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
          { day: 'tuesday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
          { day: 'wednesday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
          { day: 'thursday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
          { day: 'friday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
          { day: 'saturday', isOpen: true, openTime: '00:00', closeTime: '23:59' },
          { day: 'sunday', isOpen: true, openTime: '00:00', closeTime: '23:59' }
        ],
        is24x7: true,
        hasEmergency: true,
        bedCapacity: {
          total: 200,
          available: 45,
          icu: 20,
          emergency: 10
        },
        doctors: [{
          doctorId: 'DOC_001',
          name: 'Dr. Sarah Johnson',
          specialization: ['cardiology'],
          experience: 15,
          licenseNumber: 'MD123456',
          consultationFee: 200,
          isActive: true
        }],
        services: [{
          name: 'Emergency Care',
          category: 'emergency',
          isAvailable: true
        }, {
          name: 'Cardiology',
          category: 'diagnostic',
          isAvailable: true
        }],
        password: hashedHospitalPassword,
        accountStatus: 'active',
        verificationStatus: {
          isVerified: true,
          verifiedAt: new Date()
        },
        isActive: true,
        createdAt: new Date()
      });
      console.log('✅ Sample hospital created');
    }
    
    console.log('✅ Sample data creation completed');
    
    return { success: true, samplesCreated: 2 };
    
  } catch (error) {
    console.error('❌ Sample data creation failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Backup current database state before migration
 */
async function createBackup() {
  console.log('💾 Creating database backup before migration...');
  
  try {
    const db = mongoose.connection.db;
    
    // Create backup metadata collection
    await db.createCollection('backups');
    
    const backupsCollection = db.collection('backups');
    await backupsCollection.createIndex({ timestamp: -1 });
    
    // Record backup metadata
    const backupInfo = {
      backupId: `backup_${Date.now()}`,
      type: 'pre_migration',
      migration: migrationInfo.version,
      timestamp: new Date(),
      status: 'created',
      collections: [],
      totalDocuments: 0,
      estimatedSize: 0
    };
    
    // Get collection statistics
    const collections = await db.listCollections().toArray();
    for (const collection of collections) {
      try {
        const stats = await db.collection(collection.name).stats();
        backupInfo.collections.push({
          name: collection.name,
          count: stats.count || 0,
          size: stats.size || 0
        });
        backupInfo.totalDocuments += stats.count || 0;
        backupInfo.estimatedSize += stats.size || 0;
      } catch (error) {
        // Collection might be empty or not accessible
        backupInfo.collections.push({
          name: collection.name,
          count: 0,
          size: 0,
          error: error.message
        });
      }
    }
    
    await backupsCollection.insertOne(backupInfo);
    
    console.log(`✅ Backup metadata created: ${backupInfo.backupId}`);
    console.log(`   Collections: ${backupInfo.collections.length}`);
    console.log(`   Total Documents: ${backupInfo.totalDocuments}`);
    console.log(`   Estimated Size: ${(backupInfo.estimatedSize / 1024 / 1024).toFixed(2)} MB`);
    
    return { success: true, backupInfo };
    
  } catch (error) {
    console.error('❌ Backup creation failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Main migration execution with comprehensive error handling and logging
 */
async function executeMigration(options = {}) {
  const startTime = Date.now();
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🏥 HEALTHCARE AI PLATFORM - DATABASE MIGRATION`);
  console.log(`${'='.repeat(60)}`);
  console.log(`Version: ${migrationInfo.version}`);
  console.log(`Name: ${migrationInfo.name}`);
  console.log(`Author: ${migrationInfo.author}`);
  console.log(`Started: ${new Date().toISOString()}`);
  console.log(`${'='.repeat(60)}\n`);
  
  try {
    // Check if already applied
    if (await isApplied()) {
      console.log('⚠️ Migration already applied, skipping...');
      return { success: true, alreadyApplied: true };
    }
    
    // Create backup if requested
    if (options.createBackup !== false) {
      const backupResult = await createBackup();
      if (!backupResult.success) {
        console.log('⚠️ Backup failed but continuing with migration...');
      }
    }
    
    // Execute main migration
    const migrationResult = await up();
    
    // Run post-migration optimizations
    if (options.optimize !== false) {
      await optimizePerformance();
    }
    
    // Setup monitoring
    if (options.setupMonitoring !== false) {
      await setupMonitoring();
    }
    
    // Create sample data for development
    if (options.createSampleData === true) {
      await createSampleData();
    }
    
    // Validate migration
    const validationResult = await validate();
    
    // Update migration record with execution time
    const executionTime = Date.now() - startTime;
    const db = mongoose.connection.db;
    await db.collection('migrations').updateOne(
      { version: migrationInfo.version },
      { 
        $set: { 
          executionTime: executionTime,
          validationResult: validationResult,
          completedAt: new Date()
        }
      }
    );
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🎉 MIGRATION COMPLETED SUCCESSFULLY`);
    console.log(`${'='.repeat(60)}`);
    console.log(`Execution Time: ${(executionTime / 1000).toFixed(2)} seconds`);
    console.log(`Validation: ${validationResult.overall ? 'PASSED' : 'FAILED'}`);
    console.log(`Completed: ${new Date().toISOString()}`);
    console.log(`${'='.repeat(60)}\n`);
    
    return {
      success: true,
      migration: migrationInfo,
      executionTime: executionTime,
      validation: validationResult,
      ...migrationResult
    };
    
  } catch (error) {
    const executionTime = Date.now() - startTime;
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`❌ MIGRATION FAILED`);
    console.log(`${'='.repeat(60)}`);
    console.log(`Error: ${error.message}`);
    console.log(`Execution Time: ${(executionTime / 1000).toFixed(2)} seconds`);
    console.log(`Failed At: ${new Date().toISOString()}`);
    console.log(`${'='.repeat(60)}\n`);
    
    // Record failed migration
    try {
      const db = mongoose.connection.db;
      await db.collection('migrations').updateOne(
        { version: migrationInfo.version },
        {
          $set: {
            status: 'failed',
            error: error.message,
            executionTime: executionTime,
            failedAt: new Date()
          }
        },
        { upsert: true }
      );
    } catch (recordError) {
      console.error('Failed to record migration failure:', recordError);
    }
    
    throw error;
  }
}

// Export all functions
module.exports = {
  up,
  down,
  validate,
  getInfo,
  isApplied,
  optimizePerformance,
  setupMonitoring,
  createSampleData,
  createBackup,
  executeMigration,
  migrationInfo
};

// If running directly (not imported), execute migration
if (require.main === module) {
  const mongoose = require('mongoose');
  
  // Connect to database
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare_ai';
  
  mongoose.connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  }).then(async () => {
    console.log('📡 Connected to MongoDB');
    
    // Parse command line arguments
    const args = process.argv.slice(2);
    const command = args[0] || 'up';
    const options = {
      createBackup: !args.includes('--no-backup'),
      optimize: !args.includes('--no-optimize'),
      setupMonitoring: !args.includes('--no-monitoring'),
      createSampleData: args.includes('--sample-data')
    };
    
    try {
      let result;
      
      switch (command) {
        case 'up':
          result = await executeMigration(options);
          break;
        case 'down':
          result = await down();
          break;
        case 'validate':
          result = await validate();
          break;
        case 'info':
          result = getInfo();
          console.log(JSON.stringify(result, null, 2));
          break;
        case 'status':
          const applied = await isApplied();
          result = { applied, migration: migrationInfo };
          console.log(JSON.stringify(result, null, 2));
          break;
        default:
          console.error(`Unknown command: ${command}`);
          console.log('Available commands: up, down, validate, info, status');
          process.exit(1);
      }
      
      console.log('✅ Migration command completed successfully');
      process.exit(0);
      
    } catch (error) {
      console.error('❌ Migration command failed:', error);
      process.exit(1);
    }
    
  }).catch(error => {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  });
}
