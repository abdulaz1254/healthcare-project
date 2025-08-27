const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');
const MedicalKnowledge = require('../models/MedicalKnowledge');
const DrugInteraction = require('../models/DrugInteraction');
const Treatment = require('../models/Treatment');
const geminiAIService = require('./geminiAIService');
const aiModelService = require('./aiModelService');
const medicalDatasetService = require('./medicalDatasetService');

class DiagnosticService {
  constructor() {
    this.vitalRanges = this.initializeVitalRanges();
    this.symptomDatabase = new Map();
    this.conditionDatabase = new Map();
    this.initialized = false;
    this.initializeService();
  }

  /**
   * Initialize Diagnostic Service
   */
  async initializeService() {
    try {
      console.log('Initializing Diagnostic Service...');
      await this.loadMedicalDatabase();
      await this.loadSymptomMappings();
      await this.loadDrugInteractions();
      this.initialized = true;
      console.log('Diagnostic Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Diagnostic Service:', error);
    }
  }

  /**
   * Initialize Vital Sign Normal Ranges
   */
  initializeVitalRanges() {
    return {
      bloodPressure: {
        systolic: { min: 90, max: 140, optimal: { min: 90, max: 120 } },
        diastolic: { min: 60, max: 90, optimal: { min: 60, max: 80 } }
      },
      heartRate: {
        adult: { min: 60, max: 100, optimal: { min: 60, max: 80 } },
        child: { min: 80, max: 120 },
        elderly: { min: 50, max: 90 }
      },
      temperature: {
        celsius: { min: 36.1, max: 37.2, fever: 38.0, highFever: 39.0 },
        fahrenheit: { min: 97.0, max: 99.0, fever: 100.4, highFever: 102.2 }
      },
      bloodSugar: {
        fasting: { min: 70, max: 100, prediabetes: 126, diabetes: 126 },
        random: { min: 70, max: 140, prediabetes: 200, diabetes: 200 },
        postMeal: { min: 70, max: 140 }
      },
      oxygenSaturation: {
        normal: { min: 95, max: 100 },
        concern: { min: 90, max: 94 },
        critical: { min: 0, max: 89 }
      },
      bmi: {
        underweight: { min: 0, max: 18.5 },
        normal: { min: 18.5, max: 24.9 },
        overweight: { min: 25, max: 29.9 },
        obese: { min: 30, max: 100 }
      },
      respiratoryRate: {
        adult: { min: 12, max: 20 },
        child: { min: 20, max: 30 },
        infant: { min: 30, max: 60 }
      }
    };
  }

  /**
   * Comprehensive Vital Signs Analysis
   */
  async analyzeVitals(vitals, patientProfile = {}) {
    try {
      if (!this.initialized) {
        await this.initializeService();
      }

      const analysis = {
        overall: { status: 'normal', alerts: [], riskLevel: 'low' },
        individual: {},
        recommendations: [],
        followUp: [],
        emergencyFlags: []
      };

      // Analyze each vital sign
      if (vitals.bloodPressure) {
        analysis.individual.bloodPressure = await this.analyzeBloodPressure(
          vitals.bloodPressure, 
          patientProfile
        );
      }

      if (vitals.heartRate) {
        analysis.individual.heartRate = await this.analyzeHeartRate(
          vitals.heartRate, 
          patientProfile
        );
      }

      if (vitals.temperature) {
        analysis.individual.temperature = await this.analyzeTemperature(
          vitals.temperature, 
          patientProfile
        );
      }

      if (vitals.bloodSugar) {
        analysis.individual.bloodSugar = await this.analyzeBloodSugar(
          vitals.bloodSugar, 
          patientProfile
        );
      }

      if (vitals.oxygenSaturation) {
        analysis.individual.oxygenSaturation = await this.analyzeOxygenSaturation(
          vitals.oxygenSaturation, 
          patientProfile
        );
      }

      if (vitals.bmi) {
        analysis.individual.bmi = await this.analyzeBMI(vitals.bmi, patientProfile);
      }

      // Determine overall status
      const overallAssessment = await this.calculateOverallVitalStatus(
        analysis.individual, 
        patientProfile
      );
      
      analysis.overall = overallAssessment;

      // Get AI insights from Gemini
      const aiInsights = await geminiAIService.analyzeVitalSigns({
        vitals,
        analysis,
        patientProfile
      });

      analysis.aiInsights = aiInsights;
      analysis.riskLevel = this.determineRiskLevel(analysis.individual);

      return analysis;

    } catch (error) {
      console.error('Vital analysis error:', error);
      throw error;
    }
  }

  /**
   * Blood Pressure Analysis
   */
  async analyzeBloodPressure(bp, patientProfile) {
    const { systolic, diastolic } = bp;
    const analysis = {
      status: 'normal',
      category: '',
      alerts: [],
      recommendations: [],
      riskFactors: []
    };

    // Determine BP category
    if (systolic < 90 || diastolic < 60) {
      analysis.status = 'low';
      analysis.category = 'Hypotension';
      analysis.alerts.push('Low blood pressure detected');
      analysis.recommendations.push('Monitor for dizziness or fainting');
      analysis.recommendations.push('Increase fluid and salt intake if advised by doctor');
    } else if (systolic <= 120 && diastolic <= 80) {
      analysis.status = 'normal';
      analysis.category = 'Normal';
    } else if (systolic <= 129 && diastolic <= 80) {
      analysis.status = 'elevated';
      analysis.category = 'Elevated';
      analysis.alerts.push('Elevated blood pressure');
      analysis.recommendations.push('Lifestyle modifications recommended');
      analysis.recommendations.push('Regular monitoring advised');
    } else if (systolic <= 139 || diastolic <= 89) {
      analysis.status = 'high_stage1';
      analysis.category = 'High Blood Pressure Stage 1';
      analysis.alerts.push('Stage 1 Hypertension detected');
      analysis.recommendations.push('Consult healthcare provider');
      analysis.recommendations.push('Lifestyle changes and possible medication');
      analysis.riskFactors.push('Increased cardiovascular risk');
    } else if (systolic <= 179 || diastolic <= 119) {
      analysis.status = 'high_stage2';
      analysis.category = 'High Blood Pressure Stage 2';
      analysis.alerts.push('Stage 2 Hypertension detected');
      analysis.recommendations.push('Immediate medical consultation required');
      analysis.recommendations.push('Medication likely needed');
      analysis.riskFactors.push('Significantly increased cardiovascular risk');
    } else {
      analysis.status = 'crisis';
      analysis.category = 'Hypertensive Crisis';
      analysis.alerts.push('HYPERTENSIVE CRISIS - SEEK IMMEDIATE MEDICAL ATTENTION');
      analysis.recommendations.push('Call emergency services immediately');
      analysis.riskFactors.push('Life-threatening condition');
    }

    // Age and gender specific considerations
    if (patientProfile.age > 65) {
      analysis.recommendations.push('Elderly patients require careful monitoring');
    }

    if (patientProfile.gender === 'female' && patientProfile.pregnant) {
      analysis.recommendations.push('Pregnancy-related hypertension monitoring needed');
    }

    return analysis;
  }

  /**
   * Heart Rate Analysis
   */
  async analyzeHeartRate(hr, patientProfile) {
    const heartRate = hr.value;
    const analysis = {
      status: 'normal',
      category: '',
      alerts: [],
      recommendations: [],
      riskFactors: []
    };

    // Get age-appropriate ranges
    const ranges = this.getHeartRateRanges(patientProfile.age);

    if (heartRate < ranges.min) {
      analysis.status = 'low';
      analysis.category = 'Bradycardia';
      analysis.alerts.push('Low heart rate detected');
      
      if (heartRate < 40) {
        analysis.alerts.push('SEVERE BRADYCARDIA - Seek immediate medical attention');
        analysis.recommendations.push('Emergency medical evaluation needed');
      } else {
        analysis.recommendations.push('Monitor for symptoms like dizziness or fatigue');
        analysis.recommendations.push('Consult healthcare provider if symptomatic');
      }
    } else if (heartRate > ranges.max) {
      analysis.status = 'high';
      analysis.category = 'Tachycardia';
      analysis.alerts.push('High heart rate detected');
      
      if (heartRate > 150) {
        analysis.alerts.push('SEVERE TACHYCARDIA - Consider immediate medical attention');
        analysis.recommendations.push('Seek medical evaluation promptly');
      } else {
        analysis.recommendations.push('Rest and monitor heart rate');
        analysis.recommendations.push('Avoid stimulants like caffeine');
      }
      
      analysis.riskFactors.push('Potential cardiac stress');
    } else {
      analysis.status = 'normal';
      analysis.category = 'Normal';
    }

    // Exercise and medication considerations
    if (patientProfile.medications?.includes('beta-blocker')) {
      analysis.recommendations.push('Heart rate may be affected by beta-blocker medication');
    }

    if (patientProfile.recentExercise) {
      analysis.recommendations.push('Elevated heart rate may be due to recent physical activity');
    }

    return analysis;
  }

  /**
   * Temperature Analysis
   */
  async analyzeTemperature(temp, patientProfile) {
    const temperature = temp.value;
    const unit = temp.unit || 'celsius';
    const analysis = {
      status: 'normal',
      category: '',
      alerts: [],
      recommendations: [],
      riskFactors: []
    };

    // Convert to celsius if needed
    const tempC = unit === 'fahrenheit' ? (temperature - 32) * 5/9 : temperature;

    if (tempC < 35.0) {
      analysis.status = 'low';
      analysis.category = 'Hypothermia';
      analysis.alerts.push('HYPOTHERMIA - Seek immediate medical attention');
      analysis.recommendations.push('Warm the body gradually');
      analysis.recommendations.push('Emergency medical care needed');
      analysis.riskFactors.push('Life-threatening condition');
    } else if (tempC < 36.1) {
      analysis.status = 'low';
      analysis.category = 'Low Temperature';
      analysis.alerts.push('Below normal body temperature');
      analysis.recommendations.push('Monitor for symptoms');
      analysis.recommendations.push('Ensure adequate warmth');
    } else if (tempC <= 37.2) {
      analysis.status = 'normal';
      analysis.category = 'Normal';
    } else if (tempC <= 38.0) {
      analysis.status = 'elevated';
      analysis.category = 'Low-grade Fever';
      analysis.alerts.push('Slightly elevated temperature');
      analysis.recommendations.push('Monitor temperature regularly');
      analysis.recommendations.push('Stay hydrated and rest');
    } else if (tempC <= 39.0) {
      analysis.status = 'high';
      analysis.category = 'Moderate Fever';
      analysis.alerts.push('Fever detected');
      analysis.recommendations.push('Take fever-reducing medication if appropriate');
      analysis.recommendations.push('Increase fluid intake');
      analysis.recommendations.push('Consult healthcare provider if fever persists');
    } else if (tempC <= 40.0) {
      analysis.status = 'high';
      analysis.category = 'High Fever';
      analysis.alerts.push('High fever - Medical attention recommended');
      analysis.recommendations.push('Seek medical consultation');
      analysis.recommendations.push('Take fever-reducing medication');
      analysis.recommendations.push('Apply cooling measures');
      analysis.riskFactors.push('Risk of complications');
    } else {
      analysis.status = 'critical';
      analysis.category = 'Dangerous Fever';
      analysis.alerts.push('DANGEROUS FEVER - Seek immediate medical attention');
      analysis.recommendations.push('Emergency medical care required');
      analysis.recommendations.push('Aggressive cooling measures needed');
      analysis.riskFactors.push('Life-threatening hyperthermia');
    }

    // Age-specific considerations
    if (patientProfile.age > 65) {
      analysis.recommendations.push('Elderly patients may not develop high fever even with serious infections');
    } else if (patientProfile.age < 2) {
      analysis.recommendations.push('Infants with fever require prompt medical evaluation');
    }

    return analysis;
  }

  /**
   * Blood Sugar Analysis
   */
  async analyzeBloodSugar(bs, patientProfile) {
    const bloodSugar = bs.value;
    const testType = bs.type || 'random'; // fasting, random, postMeal
    const analysis = {
      status: 'normal',
      category: '',
      alerts: [],
      recommendations: [],
      riskFactors: []
    };

    const ranges = this.vitalRanges.bloodSugar[testType] || this.vitalRanges.bloodSugar.random;

    if (bloodSugar < 70) {
      analysis.status = 'low';
      analysis.category = 'Hypoglycemia';
      analysis.alerts.push('Low blood sugar detected');
      
      if (bloodSugar < 54) {
        analysis.alerts.push('SEVERE HYPOGLYCEMIA - Immediate treatment needed');
        analysis.recommendations.push('Consume fast-acting carbohydrates immediately');
        analysis.recommendations.push('Seek emergency medical help if symptoms severe');
      } else {
        analysis.recommendations.push('Consume 15-20g of fast-acting carbohydrates');
        analysis.recommendations.push('Recheck blood sugar in 15 minutes');
      }
      
      analysis.riskFactors.push('Risk of loss of consciousness');
    } else if (bloodSugar <= ranges.max) {
      analysis.status = 'normal';
      analysis.category = 'Normal';
    } else if (bloodSugar <= ranges.prediabetes || bloodSugar <= 199) {
      analysis.status = 'elevated';
      analysis.category = testType === 'fasting' ? 'Prediabetes Range' : 'Elevated';
      analysis.alerts.push('Elevated blood sugar levels');
      analysis.recommendations.push('Lifestyle modifications recommended');
      analysis.recommendations.push('Regular monitoring advised');
      analysis.recommendations.push('Consult healthcare provider for diabetes screening');
      analysis.riskFactors.push('Increased risk of developing diabetes');
    } else if (bloodSugar <= 250) {
      analysis.status = 'high';
      analysis.category = 'Hyperglycemia';
      analysis.alerts.push('High blood sugar detected');
      analysis.recommendations.push('Consult healthcare provider promptly');
      analysis.recommendations.push('Monitor for symptoms of diabetes');
      analysis.recommendations.push('Dietary modifications needed');
      analysis.riskFactors.push('Risk of diabetic complications');
    } else {
      analysis.status = 'critical';
      analysis.category = 'Severe Hyperglycemia';
      analysis.alerts.push('SEVERE HYPERGLYCEMIA - Seek immediate medical attention');
      analysis.recommendations.push('Emergency medical evaluation required');
      analysis.recommendations.push('Risk of diabetic ketoacidosis');
      analysis.riskFactors.push('Life-threatening condition');
    }

    // Diabetes-specific considerations
    if (patientProfile.medicalHistory?.includes('diabetes')) {
      analysis.recommendations.push('Diabetes management adjustment may be needed');
      if (patientProfile.medications?.includes('insulin')) {
        analysis.recommendations.push('Insulin dosage review recommended');
      }
    }

    return analysis;
  }

  /**
   * Oxygen Saturation Analysis
   */
  async analyzeOxygenSaturation(oxySat, patientProfile) {
    const saturation = oxySat.value;
    const analysis = {
      status: 'normal',
      category: '',
      alerts: [],
      recommendations: [],
      riskFactors: []
    };

    if (saturation >= 95) {
      analysis.status = 'normal';
      analysis.category = 'Normal';
    } else if (saturation >= 90) {
      analysis.status = 'low';
      analysis.category = 'Mild Hypoxemia';
      analysis.alerts.push('Slightly low oxygen saturation');
      analysis.recommendations.push('Monitor breathing and symptoms');
      analysis.recommendations.push('Consider supplemental oxygen if symptomatic');
      analysis.recommendations.push('Consult healthcare provider if persistent');
    } else if (saturation >= 85) {
      analysis.status = 'low';
      analysis.category = 'Moderate Hypoxemia';
      analysis.alerts.push('Low oxygen saturation - Medical attention needed');
      analysis.recommendations.push('Seek medical evaluation promptly');
      analysis.recommendations.push('Supplemental oxygen likely needed');
      analysis.riskFactors.push('Risk of organ dysfunction');
    } else {
      analysis.status = 'critical';
      analysis.category = 'Severe Hypoxemia';
      analysis.alerts.push('CRITICALLY LOW OXYGEN - Seek immediate emergency care');
      analysis.recommendations.push('Call emergency services immediately');
      analysis.recommendations.push('High-flow oxygen therapy required');
      analysis.riskFactors.push('Life-threatening hypoxemia');
    }

    // Condition-specific considerations
    if (patientProfile.medicalHistory?.includes('COPD')) {
      analysis.recommendations.push('COPD patients may have chronically lower oxygen levels');
    }

    if (patientProfile.medicalHistory?.includes('asthma')) {
      analysis.recommendations.push('Asthma exacerbation may cause low oxygen levels');
    }

    if (patientProfile.smoking) {
      analysis.recommendations.push('Smoking cessation recommended for improved oxygen levels');
    }

    return analysis;
  }

  /**
   * BMI Analysis
   */
  async analyzeBMI(bmi, patientProfile) {
    const bmiValue = bmi.value;
    const analysis = {
      status: 'normal',
      category: '',
      alerts: [],
      recommendations: [],
      riskFactors: []
    };

    if (bmiValue < 18.5) {
      analysis.status = 'low';
      analysis.category = 'Underweight';
      analysis.alerts.push('BMI indicates underweight');
      analysis.recommendations.push('Consult healthcare provider about healthy weight gain');
      analysis.recommendations.push('Ensure adequate nutrition');
      analysis.riskFactors.push('Increased risk of nutritional deficiencies');
    } else if (bmiValue < 25) {
      analysis.status = 'normal';
      analysis.category = 'Normal Weight';
      analysis.recommendations.push('Maintain current healthy weight');
    } else if (bmiValue < 30) {
      analysis.status = 'elevated';
      analysis.category = 'Overweight';
      analysis.alerts.push('BMI indicates overweight');
      analysis.recommendations.push('Consider weight reduction strategies');
      analysis.recommendations.push('Increase physical activity');
      analysis.recommendations.push('Dietary consultation recommended');
      analysis.riskFactors.push('Increased risk of cardiovascular disease');
    } else if (bmiValue < 35) {
      analysis.status = 'high';
      analysis.category = 'Obesity Class I';
      analysis.alerts.push('BMI indicates obesity');
      analysis.recommendations.push('Medical consultation for weight management');
      analysis.recommendations.push('Structured weight loss program recommended');
      analysis.riskFactors.push('Significantly increased health risks');
    } else if (bmiValue < 40) {
      analysis.status = 'high';
      analysis.category = 'Obesity Class II';
      analysis.alerts.push('BMI indicates severe obesity');
      analysis.recommendations.push('Immediate medical consultation required');
      analysis.recommendations.push('Consider bariatric intervention options');
      analysis.riskFactors.push('High risk of obesity-related complications');
    } else {
      analysis.status = 'critical';
      analysis.category = 'Obesity Class III (Extreme)';
      analysis.alerts.push('BMI indicates extreme obesity');
      analysis.recommendations.push('Urgent medical intervention required');
      analysis.recommendations.push('Comprehensive obesity management needed');
      analysis.riskFactors.push('Very high risk of life-threatening complications');
    }

    // Age and gender considerations
    if (patientProfile.age > 65) {
      analysis.recommendations.push('BMI interpretation may differ for elderly patients');
    }

    if (patientProfile.athleticBuild) {
      analysis.recommendations.push('BMI may not accurately reflect health in athletic individuals');
    }

    return analysis;
  }

  /**
   * Comprehensive Health Risk Assessment
   */
  async assessHealthRisks(healthRecords, userProfile) {
    try {
      if (!healthRecords || healthRecords.length === 0) {
        return {
          overallRisk: 'unknown',
          message: 'Insufficient data for risk assessment'
        };
      }

      const latestRecord = healthRecords[0];
      const riskFactors = [];
      const protectiveFactors = [];
      let overallRiskScore = 0;

      // Analyze recent trends
      const trends = await this.analyzeTrends(healthRecords);

      // Cardiovascular Risk Assessment
      const cvRisk = await this.assessCardiovascularRisk(latestRecord, userProfile, trends);
      if (cvRisk.risk > 0.2) {
        riskFactors.push({
          category: 'Cardiovascular',
          risk: cvRisk.risk,
          factors: cvRisk.factors,
          recommendations: cvRisk.recommendations
        });
      }

      // Diabetes Risk Assessment
      const diabetesRisk = await this.assessDiabetesRisk(latestRecord, userProfile, trends);
      if (diabetesRisk.risk > 0.15) {
        riskFactors.push({
          category: 'Diabetes',
          risk: diabetesRisk.risk,
          factors: diabetesRisk.factors,
          recommendations: diabetesRisk.recommendations
        });
      }

      // Metabolic Risk Assessment
      const metabolicRisk = await this.assessMetabolicRisk(latestRecord, userProfile);
      if (metabolicRisk.risk > 0.1) {
        riskFactors.push({
          category: 'Metabolic Syndrome',
          risk: metabolicRisk.risk,
          factors: metabolicRisk.factors,
          recommendations: metabolicRisk.recommendations
        });
      }

      // Calculate overall risk score
      overallRiskScore = this.calculateOverallRisk(riskFactors, userProfile);

      // Get AI-powered risk insights
      const aiRiskAnalysis = await geminiAIService.assessComprehensiveRisk({
        healthRecords,
        userProfile,
        riskFactors,
        overallRiskScore
      });

      return {
        overallRisk: this.categorizeRisk(overallRiskScore),
        riskScore: overallRiskScore,
        riskFactors,
        protectiveFactors,
        trends,
        aiInsights: aiRiskAnalysis,
        recommendations: this.generateRiskRecommendations(riskFactors, userProfile),
        lastAssessed: new Date()
      };

    } catch (error) {
      console.error('Health risk assessment error:', error);
      throw error;
    }
  }

  /**
   * Find Possible Medical Conditions
   */
  async findPossibleConditions(symptoms, patientProfile = {}) {
    try {
      if (!Array.isArray(symptoms) || symptoms.length === 0) {
        return [];
      }

      // Query medical knowledge base
      const conditions = await MedicalKnowledge.find({
        $or: [
          { symptoms: { $in: symptoms } },
          { keywords: { $in: symptoms } }
        ]
      }).limit(20);

      // Calculate probability scores for each condition
      const scoredConditions = conditions.map(condition => {
        const score = this.calculateConditionProbability(
          symptoms, 
          condition.symptoms, 
          condition.keywords || [],
          patientProfile
        );

        return {
          name: condition.name,
          description: condition.description,
          probability: score.probability,
          matchingSymptoms: score.matchingSymptoms,
          severity: condition.severity,
          urgency: condition.urgency,
          specialization: condition.specialization,
          commonTreatments: condition.treatments?.slice(0, 3) || [],
          riskFactors: condition.riskFactors || [],
          complications: condition.complications || []
        };
      });

      // Sort by probability and filter out very low probability matches
      const filteredConditions = scoredConditions
        .filter(condition => condition.probability > 0.1)
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 10);

      // Get AI refinement of the condition list
      const refinedConditions = await geminiAIService.refineConditionProbabilities({
        symptoms,
        patientProfile,
        initialConditions: filteredConditions
      });

      return refinedConditions;

    } catch (error) {
      console.error('Find possible conditions error:', error);
      return [];
    }
  }

  /**
   * Drug Interaction Checker
   */
  async checkDrugInteractions(medications, newMedication = null) {
    try {
      const drugList = newMedication ? [...medications, newMedication] : medications;
      
      if (drugList.length < 2) {
        return { hasInteractions: false, interactions: [] };
      }

      const interactions = [];

      // Check each pair of medications
      for (let i = 0; i < drugList.length; i++) {
        for (let j = i + 1; j < drugList.length; j++) {
          const interaction = await DrugInteraction.findOne({
            $or: [
              { 
                drug1: { $regex: drugList[i], $options: 'i' },
                drug2: { $regex: drugList[j], $options: 'i' }
              },
              { 
                drug1: { $regex: drugList[j], $options: 'i' },
                drug2: { $regex: drugList[i], $options: 'i' }
              }
            ]
          });

          if (interaction) {
            interactions.push({
              drug1: drugList[i],
              drug2: drugList[j],
              severity: interaction.severity,
              description: interaction.description,
              recommendation: interaction.recommendation,
              clinicalSignificance: interaction.clinicalSignificance
            });
          }
        }
      }

      // Get additional AI analysis for complex interactions
      const aiInteractionAnalysis = await geminiAIService.analyzeDrugInteractions({
        medications: drugList,
        foundInteractions: interactions
      });

      return {
        hasInteractions: interactions.length > 0,
        interactions: interactions.sort((a, b) => 
          this.getSeverityScore(b.severity) - this.getSeverityScore(a.severity)
        ),
        aiAnalysis: aiInteractionAnalysis,
        recommendations: this.generateInteractionRecommendations(interactions)
      };

    } catch (error) {
      console.error('Drug interaction check error:', error);
      return { hasInteractions: false, interactions: [], error: error.message };
    }
  }

  /**
   * Generate Diagnostic Report
   */
  async generateDiagnosticReport(patientData) {
    try {
      const {
        userId,
        symptoms = [],
        vitals,
        medicalHistory = [],
        currentMedications = [],
        chiefComplaint
      } = patientData;

      // Get patient profile
      const patient = await User.findById(userId);
      if (!patient) {
        throw new Error('Patient not found');
      }

      const report = {
        patientId: userId,
        reportDate: new Date(),
        chiefComplaint,
        presentingSymptoms: symptoms,
        vitalSigns: {},
        assessments: {},
        recommendations: [],
        redFlags: [],
        followUp: {},
        disclaimer: "This diagnostic report is generated by AI and should not replace professional medical consultation."
      };

      // Analyze vital signs if provided
      if (vitals) {
        report.vitalSigns = await this.analyzeVitals(vitals, {
          age: patient.age,
          gender: patient.gender,
          medicalHistory,
          medications: currentMedications
        });
      }

      // Find possible conditions
      if (symptoms.length > 0) {
        report.assessments.possibleConditions = await this.findPossibleConditions(
          symptoms,
          { age: patient.age, gender: patient.gender, medicalHistory }
        );

        // Identify red flag symptoms
        report.redFlags = this.identifyRedFlags(symptoms);
      }

      // Check drug interactions
      if (currentMedications.length > 0) {
        report.assessments.drugInteractions = await this.checkDrugInteractions(
          currentMedications
        );
      }

      // Comprehensive health risk assessment
      const healthRecords = await HealthRecord.find({ userId })
        .sort({ recordDate: -1 })
        .limit(10);

      if (healthRecords.length > 0) {
        report.assessments.healthRisks = await this.assessHealthRisks(
          healthRecords,
          patient
        );
      }

      // Generate comprehensive AI analysis
      const comprehensiveAnalysis = await geminiAIService.generateDiagnosticReport({
        patient,
        symptoms,
        vitals,
        medicalHistory,
        assessments: report.assessments,
        redFlags: report.redFlags
      });

      report.aiAnalysis = comprehensiveAnalysis;
      report.recommendations = comprehensiveAnalysis.recommendations;
      report.followUp = comprehensiveAnalysis.followUp;

      return report;

    } catch (error) {
      console.error('Diagnostic report generation error:', error);
      throw error;
    }
  }

  // Helper Methods

  /**
   * Load Medical Database
   */
  async loadMedicalDatabase() {
    try {
      const conditionsCount = await MedicalKnowledge.countDocuments();
      if (conditionsCount === 0) {
        console.log('Loading medical database...');
        await medicalDatasetService.loadMedicalConditions();
      }
      console.log(`Medical database loaded: ${conditionsCount} conditions`);
    } catch (error) {
      console.error('Medical database loading error:', error);
    }
  }

  /**
   * Load Symptom Mappings
   */
  async loadSymptomMappings() {
    const symptomMappings = {
      'fever': ['high temperature', 'pyrexia', 'hyperthermia'],
      'headache': ['head pain', 'cephalgia', 'migraine'],
      'nausea': ['feeling sick', 'queasy', 'upset stomach'],
      'fatigue': ['tiredness', 'exhaustion', 'weakness'],
      'dizziness': ['light-headed', 'vertigo', 'unsteady'],
      'chest pain': ['chest discomfort', 'chest tightness', 'angina'],
      'shortness of breath': ['breathlessness', 'dyspnea', 'difficulty breathing'],
      'abdominal pain': ['stomach pain', 'belly ache', 'abdominal discomfort']
    };

    for (const [primary, alternatives] of Object.entries(symptomMappings)) {
      this.symptomDatabase.set(primary, alternatives);
    }
  }

  /**
   * Load Drug Interactions
   */
  async loadDrugInteractions() {
    try {
      const interactionsCount = await DrugInteraction.countDocuments();
      if (interactionsCount === 0) {
        console.log('Loading drug interactions database...');
        await medicalDatasetService.loadDrugInteractions();
      }
      console.log(`Drug interactions loaded: ${interactionsCount} interactions`);
    } catch (error) {
      console.error('Drug interactions loading error:', error);
    }
  }

  /**
   * Get Heart Rate Ranges by Age
   */
  getHeartRateRanges(age) {
    if (age < 18) return this.vitalRanges.heartRate.child;
    if (age > 65) return this.vitalRanges.heartRate.elderly;
    return this.vitalRanges.heartRate.adult;
  }

  /**
   * Calculate Overall Vital Status
   */
  async calculateOverallVitalStatus(individualAnalyses, patientProfile) {
    let alertCount = 0;
    let criticalCount = 0;
    let allAlerts = [];
    let highestRiskLevel = 'low';

    for (const [vital, analysis] of Object.entries(individualAnalyses)) {
      if (analysis.alerts && analysis.alerts.length > 0) {
        alertCount += analysis.alerts.length;
        allAlerts = [...allAlerts, ...analysis.alerts];
        
        if (analysis.status === 'critical' || analysis.status === 'crisis') {
          criticalCount++;
          highestRiskLevel = 'critical';
        } else if (analysis.status === 'high' && highestRiskLevel !== 'critical') {
          highestRiskLevel = 'high';
        } else if (analysis.status === 'elevated' && !['high', 'critical'].includes(highestRiskLevel)) {
          highestRiskLevel = 'medium';
        }
      }
    }

    let overallStatus = 'normal';
    if (criticalCount > 0) {
      overallStatus = 'critical';
    } else if (alertCount > 2) {
      overallStatus = 'concerning';
    } else if (alertCount > 0) {
      overallStatus = 'monitoring_needed';
    }

    return {
      status: overallStatus,
      riskLevel: highestRiskLevel,
      alerts: allAlerts,
      criticalFlags: criticalCount,
      totalAlerts: alertCount,
      summary: this.generateVitalStatusSummary(overallStatus, alertCount, criticalCount)
    };
  }

  /**
   * Generate Vital Status Summary
   */
  generateVitalStatusSummary(status, alertCount, criticalCount) {
    if (criticalCount > 0) {
      return `${criticalCount} critical vital sign(s) detected. Immediate medical attention required.`;
    } else if (status === 'concerning') {
      return `${alertCount} vital signs outside normal range. Medical consultation recommended.`;
    } else if (status === 'monitoring_needed') {
      return `${alertCount} vital sign(s) need monitoring. Continue regular health tracking.`;
    } else {
      return 'All vital signs within normal ranges.';
    }
  }

  /**
   * Determine Risk Level
   */
  determineRiskLevel(individualAnalyses) {
    const statusPriority = {
      'critical': 4,
      'crisis': 4,
      'high': 3,
      'elevated': 2,
      'low': 1,
      'normal': 0
    };

    let maxPriority = 0;
    for (const analysis of Object.values(individualAnalyses)) {
      const priority = statusPriority[analysis.status] || 0;
      maxPriority = Math.max(maxPriority, priority);
    }

    if (maxPriority >= 4) return 'critical';
    if (maxPriority >= 3) return 'high';
    if (maxPriority >= 2) return 'medium';
    return 'low';
  }

  /**
   * Calculate Condition Probability
   */
  calculateConditionProbability(patientSymptoms, conditionSymptoms, keywords, patientProfile) {
    const allConditionTerms = [...conditionSymptoms, ...(keywords || [])];
    const matchingSymptoms = [];
    let matches = 0;

    for (const symptom of patientSymptoms) {
      for (const conditionTerm of allConditionTerms) {
        if (this.symptomsMatch(symptom, conditionTerm)) {
          matches++;
          matchingSymptoms.push(symptom);
          break;
        }
      }
    }

    let baseProbability = matches / Math.max(allConditionTerms.length, patientSymptoms.length);

    // Adjust based on patient demographics
    if (patientProfile.age && patientProfile.gender) {
      // Add age and gender-based adjustments here
      // This would typically use epidemiological data
    }

    return {
      probability: Math.min(baseProbability, 1.0),
      matchingSymptoms
    };
  }

  /**
   * Check if Symptoms Match
   */
  symptomsMatch(symptom1, symptom2) {
    const s1 = symptom1.toLowerCase().trim();
    const s2 = symptom2.toLowerCase().trim();

    // Direct match
    if (s1 === s2) return true;

    // Partial match
    if (s1.includes(s2) || s2.includes(s1)) return true;

    // Check synonym mappings
    for (const [primary, alternatives] of this.symptomDatabase.entries()) {
      if ((primary === s1 && alternatives.includes(s2)) ||
          (primary === s2 && alternatives.includes(s1))) {
        return true;
      }
    }

    return false;
  }

  /**
   * Identify Red Flag Symptoms
   */
  identifyRedFlags(symptoms) {
    const redFlagSymptoms = [
      'chest pain',
            'severe headache',
      'difficulty breathing',
      'loss of consciousness',
      'severe abdominal pain',
      'sudden severe pain',
      'blood in vomit',
      'blood in stool',
      'severe bleeding',
      'signs of stroke',
      'seizure',
      'severe allergic reaction',
      'high fever with stiff neck',
      'sudden vision loss',
      'severe chest tightness',
      'difficulty swallowing',
      'severe dizziness',
      'fainting',
      'rapid heart rate with chest pain',
      'severe shortness of breath',
      'coughing up blood',
      'sudden weakness',
      'confusion',
      'severe dehydration'
    ];

    const identifiedRedFlags = [];

    for (const symptom of symptoms) {
      for (const redFlag of redFlagSymptoms) {
        if (this.symptomsMatch(symptom, redFlag)) {
          identifiedRedFlags.push({
            symptom: symptom,
            redFlag: redFlag,
            urgency: 'immediate',
            action: 'Seek emergency medical care immediately',
            reason: this.getRedFlagReason(redFlag)
          });
        }
      }
    }

    return identifiedRedFlags;
  }

  /**
   * Get Red Flag Reason
   */
  getRedFlagReason(redFlag) {
    const reasons = {
      'chest pain': 'Could indicate heart attack or other cardiac emergency',
      'severe headache': 'May indicate stroke, meningitis, or brain hemorrhage',
      'difficulty breathing': 'Could indicate respiratory emergency or cardiac issue',
      'loss of consciousness': 'Indicates serious neurological or cardiac problem',
      'severe abdominal pain': 'May indicate appendicitis, perforation, or other surgical emergency',
      'blood in vomit': 'Could indicate internal bleeding',
      'blood in stool': 'May indicate gastrointestinal bleeding',
      'severe bleeding': 'Risk of shock and organ failure',
      'signs of stroke': 'Time-critical condition requiring immediate treatment',
      'seizure': 'Requires immediate medical evaluation and treatment',
      'severe allergic reaction': 'Risk of anaphylaxis and airway obstruction',
      'high fever with stiff neck': 'Could indicate meningitis',
      'sudden vision loss': 'May indicate stroke or retinal emergency'
    };

    return reasons[redFlag] || 'Requires immediate medical evaluation';
  }

  /**
   * Analyze Trends
   */
  async analyzeTrends(healthRecords) {
    if (healthRecords.length < 3) {
      return { insufficient_data: true };
    }

    const sortedRecords = healthRecords.sort((a, b) => 
      new Date(a.recordDate) - new Date(b.recordDate)
    );

    const trends = {
      bloodPressure: this.calculateVitalTrend(sortedRecords, 'bloodPressure'),
      heartRate: this.calculateVitalTrend(sortedRecords, 'heartRate'),
      weight: this.calculateVitalTrend(sortedRecords, 'weight'),
      bmi: this.calculateVitalTrend(sortedRecords, 'bmi'),
      healthScore: this.calculateHealthScoreTrend(sortedRecords),
      overall: 'stable'
    };

    // Determine overall trend
    const trendDirections = Object.values(trends)
      .filter(trend => trend && trend.direction)
      .map(trend => trend.direction);

    if (trendDirections.filter(d => d === 'worsening').length >= 2) {
      trends.overall = 'worsening';
    } else if (trendDirections.filter(d => d === 'improving').length >= 2) {
      trends.overall = 'improving';
    }

    return trends;
  }

  /**
   * Calculate Vital Trend
   */
  calculateVitalTrend(records, vitalType) {
    const values = records
      .map(record => {
        const vital = record.vitals[vitalType];
        if (vitalType === 'bloodPressure') {
          return vital?.systolic || null;
        }
        return vital?.value || null;
      })
      .filter(val => val !== null);

    if (values.length < 3) return null;

    // Calculate trend using linear regression slope
    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = values.reduce((sum, val, index) => sum + (index * val), 0);
    const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const percentChange = ((values[values.length - 1] - values[0]) / values[0]) * 100;

    let direction = 'stable';
    let significance = 'minor';

    if (Math.abs(slope) > 0.1) {
      direction = slope > 0 ? 'increasing' : 'decreasing';
      significance = Math.abs(percentChange) > 10 ? 'significant' : 'moderate';
    }

    // Determine if trend is concerning based on vital type
    let concerning = false;
    if (vitalType === 'bloodPressure' && slope > 1) concerning = true;
    if (vitalType === 'weight' && Math.abs(percentChange) > 15) concerning = true;
    if (vitalType === 'heartRate' && Math.abs(slope) > 2) concerning = true;

    return {
      direction,
      slope: Math.round(slope * 100) / 100,
      percentChange: Math.round(percentChange * 100) / 100,
      significance,
      concerning,
      dataPoints: values.length,
      latestValue: values[values.length - 1],
      earliestValue: values[0]
    };
  }

  /**
   * Calculate Health Score Trend
   */
  calculateHealthScoreTrend(records) {
    const scores = records
      .map(record => record.healthScore)
      .filter(score => score !== null && score !== undefined);

    if (scores.length < 3) return null;

    const latestScore = scores[scores.length - 1];
    const earliestScore = scores[0];
    const change = latestScore - earliestScore;
    const percentChange = (change / earliestScore) * 100;

    let direction = 'stable';
    if (change > 5) {
      direction = 'improving';
    } else if (change < -5) {
      direction = 'worsening';
    }

    return {
      direction,
      change: Math.round(change),
      percentChange: Math.round(percentChange * 100) / 100,
      latestScore,
      earliestScore,
      dataPoints: scores.length,
      concerning: direction === 'worsening' && Math.abs(change) > 10
    };
  }

  /**
   * Assess Cardiovascular Risk
   */
  async assessCardiovascularRisk(healthRecord, userProfile, trends) {
    let riskScore = 0;
    const factors = [];
    const recommendations = [];

    // Age factor
    if (userProfile.age > 45 && userProfile.gender === 'male') {
      riskScore += 0.1;
      factors.push('Male over 45');
    } else if (userProfile.age > 55 && userProfile.gender === 'female') {
      riskScore += 0.1;
      factors.push('Female over 55');
    }

    // Blood pressure
    const bp = healthRecord.vitals.bloodPressure;
    if (bp && bp.systolic > 140) {
      riskScore += 0.15;
      factors.push('Elevated blood pressure');
      recommendations.push('Blood pressure management');
    }

    // BMI
    const bmi = healthRecord.vitals.bmi;
    if (bmi && bmi.value > 30) {
      riskScore += 0.1;
      factors.push('Obesity');
      recommendations.push('Weight management program');
    }

    // Smoking
    if (userProfile.smokingStatus === 'current') {
      riskScore += 0.2;
      factors.push('Current smoking');
      recommendations.push('Smoking cessation program');
    }

    // Family history
    if (userProfile.familyHistory?.includes('heart_disease')) {
      riskScore += 0.1;
      factors.push('Family history of heart disease');
    }

    // Diabetes
    if (userProfile.medicalHistory?.includes('diabetes')) {
      riskScore += 0.15;
      factors.push('Diabetes');
      recommendations.push('Diabetes management optimization');
    }

    // Trends
    if (trends.bloodPressure?.direction === 'increasing' && trends.bloodPressure.concerning) {
      riskScore += 0.05;
      factors.push('Worsening blood pressure trend');
    }

    return {
      risk: Math.min(riskScore, 1.0),
      factors,
      recommendations
    };
  }

  /**
   * Assess Diabetes Risk
   */
  async assessDiabetesRisk(healthRecord, userProfile, trends) {
    let riskScore = 0;
    const factors = [];
    const recommendations = [];

    // Age factor
    if (userProfile.age > 45) {
      riskScore += 0.1;
      factors.push('Age over 45');
    }

    // BMI
    const bmi = healthRecord.vitals.bmi;
    if (bmi && bmi.value > 25) {
      riskScore += 0.1;
      factors.push('Overweight');
      recommendations.push('Weight management');
    }

    // Blood sugar
    const bloodSugar = healthRecord.vitals.bloodSugar;
    if (bloodSugar && bloodSugar.value > 100) {
      riskScore += 0.15;
      factors.push('Elevated blood glucose');
      recommendations.push('Blood sugar monitoring');
    }

    // Family history
    if (userProfile.familyHistory?.includes('diabetes')) {
      riskScore += 0.15;
      factors.push('Family history of diabetes');
    }

    // Sedentary lifestyle
    if (userProfile.activityLevel === 'sedentary') {
      riskScore += 0.1;
      factors.push('Sedentary lifestyle');
      recommendations.push('Increase physical activity');
    }

    // Hypertension
    const bp = healthRecord.vitals.bloodPressure;
    if (bp && bp.systolic > 140) {
      riskScore += 0.1;
      factors.push('Hypertension');
    }

    return {
      risk: Math.min(riskScore, 1.0),
      factors,
      recommendations
    };
  }

  /**
   * Assess Metabolic Risk
   */
  async assessMetabolicRisk(healthRecord, userProfile) {
    let riskScore = 0;
    const factors = [];
    const recommendations = [];

    // Waist circumference (if available)
    if (userProfile.waistCircumference) {
      const threshold = userProfile.gender === 'male' ? 102 : 88; // cm
      if (userProfile.waistCircumference > threshold) {
        riskScore += 0.15;
        factors.push('Abdominal obesity');
        recommendations.push('Focus on reducing abdominal fat');
      }
    }

    // Blood pressure
    const bp = healthRecord.vitals.bloodPressure;
    if (bp && (bp.systolic >= 130 || bp.diastolic >= 85)) {
      riskScore += 0.1;
      factors.push('Elevated blood pressure');
    }

    // Blood sugar
    const bloodSugar = healthRecord.vitals.bloodSugar;
    if (bloodSugar && bloodSugar.value >= 100) {
      riskScore += 0.1;
      factors.push('Elevated fasting glucose');
    }

    // BMI as proxy for metabolic risk
    const bmi = healthRecord.vitals.bmi;
    if (bmi && bmi.value > 30) {
      riskScore += 0.1;
      factors.push('Obesity');
    }

    return {
      risk: Math.min(riskScore, 1.0),
      factors,
      recommendations
    };
  }

  /**
   * Calculate Overall Risk Score
   */
  calculateOverallRisk(riskFactors, userProfile) {
    if (riskFactors.length === 0) return 0;

    const weightedRisks = riskFactors.map(factor => {
      let weight = 1;
      
      // Weight cardiovascular risk higher for older patients
      if (factor.category === 'Cardiovascular' && userProfile.age > 50) {
        weight = 1.5;
      }
      
      // Weight diabetes risk higher for obese patients
      if (factor.category === 'Diabetes' && userProfile.bmi > 30) {
        weight = 1.3;
      }

      return factor.risk * weight;
    });

    const averageRisk = weightedRisks.reduce((sum, risk) => sum + risk, 0) / weightedRisks.length;
    return Math.min(averageRisk, 1.0);
  }

  /**
   * Categorize Risk Level
   */
  categorizeRisk(riskScore) {
    if (riskScore < 0.25) return 'low';
    if (riskScore < 0.5) return 'moderate';
    if (riskScore < 0.75) return 'high';
    return 'very_high';
  }

  /**
   * Generate Risk Recommendations
   */
  generateRiskRecommendations(riskFactors, userProfile) {
    const recommendations = [];

    // General recommendations based on risk factors
    const allFactors = riskFactors.flatMap(rf => rf.factors);
    const allRecommendations = riskFactors.flatMap(rf => rf.recommendations);

    // Remove duplicates
    const uniqueRecommendations = [...new Set(allRecommendations)];

    // Add general lifestyle recommendations
    if (allFactors.includes('Overweight') || allFactors.includes('Obesity')) {
      recommendations.push({
        category: 'Lifestyle',
        priority: 'high',
        recommendation: 'Implement a structured weight loss program',
        details: 'Combine caloric restriction with regular exercise for sustainable weight loss'
      });
    }

    if (allFactors.includes('Sedentary lifestyle')) {
      recommendations.push({
        category: 'Exercise',
        priority: 'high',
        recommendation: 'Increase physical activity to at least 150 minutes per week',
        details: 'Include both aerobic exercise and resistance training'
      });
    }

    if (allFactors.includes('Current smoking')) {
      recommendations.push({
        category: 'Lifestyle',
        priority: 'critical',
        recommendation: 'Immediate smoking cessation',
        details: 'Consider nicotine replacement therapy or prescription medications'
      });
    }

    // Medical follow-up recommendations
    if (riskFactors.length > 0) {
      recommendations.push({
        category: 'Medical',
        priority: 'medium',
        recommendation: 'Regular healthcare monitoring',
        details: 'Schedule follow-up appointments to monitor risk factors'
      });
    }

    return recommendations;
  }

  /**
   * Get Severity Score for Drug Interactions
   */
  getSeverityScore(severity) {
    const scores = {
      'minor': 1,
      'moderate': 2,
      'major': 3,
      'contraindicated': 4
    };
    return scores[severity.toLowerCase()] || 0;
  }

  /**
   * Generate Interaction Recommendations
   */
  generateInteractionRecommendations(interactions) {
    const recommendations = [];

    for (const interaction of interactions) {
      switch (interaction.severity.toLowerCase()) {
        case 'contraindicated':
          recommendations.push({
            priority: 'critical',
            message: `AVOID: ${interaction.drug1} and ${interaction.drug2} should not be used together`,
            action: 'Contact healthcare provider immediately to discuss alternatives'
          });
          break;
        case 'major':
          recommendations.push({
            priority: 'high',
            message: `CAUTION: ${interaction.drug1} and ${interaction.drug2} may have serious interactions`,
            action: 'Consult healthcare provider before combining these medications'
          });
          break;
        case 'moderate':
          recommendations.push({
            priority: 'medium',
            message: `MONITOR: ${interaction.drug1} and ${interaction.drug2} may interact`,
            action: 'Monitor for side effects and inform healthcare provider'
          });
          break;
        case 'minor':
          recommendations.push({
            priority: 'low',
            message: `AWARE: Minor interaction possible between ${interaction.drug1} and ${interaction.drug2}`,
            action: 'Be aware of potential mild effects'
          });
          break;
      }
    }

    return recommendations;
  }

  /**
   * Get Monitoring Recommendations
   */
  getMonitoringRecommendations(symptoms) {
    const recommendations = [];

    // Symptom-specific monitoring
    if (symptoms.includes('chest pain')) {
      recommendations.push({
        parameter: 'Chest pain episodes',
        frequency: 'Monitor continuously',
        action: 'Seek immediate care if pain worsens or persists'
      });
    }

    if (symptoms.includes('headache')) {
      recommendations.push({
        parameter: 'Headache severity and frequency',
        frequency: 'Track daily',
        action: 'Note triggers and response to treatment'
      });
    }

    if (symptoms.includes('fever')) {
      recommendations.push({
        parameter: 'Body temperature',
        frequency: 'Every 4 hours',
        action: 'Seek medical care if fever exceeds 39°C (102°F)'
      });
    }

    // General monitoring
    recommendations.push({
      parameter: 'Symptom progression',
      frequency: 'Daily assessment',
      action: 'Track improvement or worsening of symptoms'
    });

    return recommendations;
  }

  /**
   * Assess Treatment Urgency
   */
  assessTreatmentUrgency(symptoms, vitalSigns) {
    let urgency = 'routine';
    const urgentSymptoms = [
      'chest pain', 'difficulty breathing', 'severe headache',
      'high fever', 'severe pain', 'bleeding', 'confusion'
    ];

    // Check for urgent symptoms
    for (const symptom of symptoms) {
      for (const urgent of urgentSymptoms) {
        if (this.symptomsMatch(symptom, urgent)) {
          urgency = 'urgent';
          break;
        }
      }
      if (urgency === 'urgent') break;
    }

    // Check vital signs for urgency
    if (vitalSigns) {
      const bp = vitalSigns.bloodPressure;
      const temp = vitalSigns.temperature;
      const hr = vitalSigns.heartRate;
      const oxySat = vitalSigns.oxygenSaturation;

      if ((bp && (bp.systolic > 180 || bp.diastolic > 120)) ||
          (temp && temp.value > 39.5) ||
          (hr && (hr.value > 120 || hr.value < 50)) ||
          (oxySat && oxySat.value < 90)) {
        urgency = 'emergency';
      }
    }

    return {
      level: urgency,
      timeframe: this.getUrgencyTimeframe(urgency),
      recommendation: this.getUrgencyRecommendation(urgency)
    };
  }

  /**
   * Get Urgency Timeframe
   */
  getUrgencyTimeframe(urgency) {
    switch (urgency) {
      case 'emergency': return 'Immediate (within minutes)';
      case 'urgent': return 'Within 24 hours';
      case 'routine': return 'Within 1-2 weeks';
      default: return 'As scheduled';
    }
  }

  /**
   * Get Urgency Recommendation
   */
  getUrgencyRecommendation(urgency) {
    switch (urgency) {
      case 'emergency': return 'Seek emergency medical care immediately';
      case 'urgent': return 'Contact healthcare provider within 24 hours';
      case 'routine': return 'Schedule regular appointment';
      default: return 'Follow up as needed';
    }
  }
}

// Export singleton instance
const diagnosticService = new DiagnosticService();
module.exports = diagnosticService;
