const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const csv = require('csv-parser');
const MedicalKnowledge = require('../models/MedicalKnowledge');
const DrugInteraction = require('../models/DrugInteraction');
const Treatment = require('../models/Treatment');
const TreatmentOutcome = require('../models/TreatmentOutcome');
const { createReadStream } = require('fs');

class MedicalDatasetService {
  constructor() {
    this.datasetsPath = path.join(__dirname, '../datasets');
    this.apiKeys = {
      fhir: process.env.FHIR_API_KEY,
      mesh: process.env.MESH_API_KEY,
      rxnorm: process.env.RXNORM_API_KEY
    };
    this.datasetUrls = {
      icd10: 'https://raw.githubusercontent.com/kamillamagna/ICD-10-CSV/master/codes.csv',
      drugs: 'https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json',
      symptoms: 'https://raw.githubusercontent.com/mmcdermott/medical-datasets/main/symptoms.csv'
    };
    this.initialized = false;
    this.loadingProgress = new Map();
  }

  /**
   * Initialize Medical Dataset Service
   */
  async initializeService() {
    try {
      console.log('Initializing Medical Dataset Service...');
      
      // Create datasets directory if it doesn't exist
      await this.ensureDatasetDirectory();
      
      // Load initial medical datasets
      await this.loadCoreDatasets();
      
      this.initialized = true;
      console.log('Medical Dataset Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Medical Dataset Service:', error);
      throw error;
    }
  }

  /**
   * Ensure Dataset Directory Exists
   */
  async ensureDatasetDirectory() {
    try {
      await fs.access(this.datasetsPath);
    } catch {
      await fs.mkdir(this.datasetsPath, { recursive: true });
      console.log('Created datasets directory');
    }
  }

  /**
   * Load Core Medical Datasets
   */
  async loadCoreDatasets() {
    try {
      // Check if core data already exists
      const knowledgeCount = await MedicalKnowledge.countDocuments();
      const drugCount = await DrugInteraction.countDocuments();

      if (knowledgeCount === 0) {
        console.log('Loading medical conditions dataset...');
        await this.loadMedicalConditions();
      }

      if (drugCount === 0) {
        console.log('Loading drug interactions dataset...');
        await this.loadDrugInteractions();
      }

      // Load additional datasets
      await this.loadTreatmentProtocols();
      await this.loadSymptomMappings();

      console.log('Core medical datasets loaded successfully');
    } catch (error) {
      console.error('Error loading core datasets:', error);
      throw error;
    }
  }

  /**
   * Load Medical Conditions from Multiple Sources
   */
  async loadMedicalConditions() {
    try {
      this.setLoadingProgress('medical-conditions', 0, 'Starting...');

      // Load from built-in comprehensive dataset
      const conditions = this.getComprehensiveMedicalConditions();
      
      let processed = 0;
      const total = conditions.length;

      for (const condition of conditions) {
        try {
          const existingCondition = await MedicalKnowledge.findOne({
            name: condition.name
          });

          if (!existingCondition) {
            await MedicalKnowledge.create({
              name: condition.name,
              description: condition.description,
              category: condition.category,
              symptoms: condition.symptoms,
              causes: condition.causes || [],
              riskFactors: condition.riskFactors || [],
              complications: condition.complications || [],
              treatments: condition.treatments || [],
              prevention: condition.prevention || [],
              severity: condition.severity || 'moderate',
              urgency: condition.urgency || 'routine',
              specialization: condition.specialization || 'General Practice',
              prevalence: condition.prevalence || 'uncommon',
              ageGroups: condition.ageGroups || ['adult'],
              keywords: condition.keywords || [],
              icd10Codes: condition.icd10Codes || [],
              relatedConditions: condition.relatedConditions || [],
              diagnosticCriteria: condition.diagnosticCriteria || [],
              prognosis: condition.prognosis || 'Variable',
              lastUpdated: new Date()
            });
          }

          processed++;
          this.setLoadingProgress('medical-conditions', (processed / total) * 100, `Processed ${processed}/${total} conditions`);

        } catch (error) {
          console.error(`Error processing condition ${condition.name}:`, error);
        }
      }

      // Load additional conditions from external APIs if available
      await this.loadFromExternalSources();

      this.setLoadingProgress('medical-conditions', 100, 'Completed');
      console.log(`Loaded ${processed} medical conditions`);

    } catch (error) {
      console.error('Error loading medical conditions:', error);
      throw error;
    }
  }

  /**
   * Load Drug Interactions Dataset
   */
  async loadDrugInteractions() {
    try {
      this.setLoadingProgress('drug-interactions', 0, 'Starting...');

      const interactions = this.getComprehensiveDrugInteractions();
      
      let processed = 0;
      const total = interactions.length;

      for (const interaction of interactions) {
        try {
          const existingInteraction = await DrugInteraction.findOne({
            drug1: interaction.drug1,
            drug2: interaction.drug2
          });

          if (!existingInteraction) {
            await DrugInteraction.create({
              drug1: interaction.drug1,
              drug2: interaction.drug2,
              severity: interaction.severity,
              description: interaction.description,
              mechanism: interaction.mechanism || 'Unknown',
              clinicalSignificance: interaction.clinicalSignificance || 'Moderate',
              recommendation: interaction.recommendation || 'Monitor therapy',
              documentation: interaction.documentation || 'Good',
              onset: interaction.onset || 'Delayed',
              management: interaction.management || 'Monitor patient closely',
              references: interaction.references || [],
              lastUpdated: new Date()
            });
          }

          processed++;
          this.setLoadingProgress('drug-interactions', (processed / total) * 100, `Processed ${processed}/${total} interactions`);

        } catch (error) {
          console.error(`Error processing interaction ${interaction.drug1} - ${interaction.drug2}:`, error);
        }
      }

      this.setLoadingProgress('drug-interactions', 100, 'Completed');
      console.log(`Loaded ${processed} drug interactions`);

    } catch (error) {
      console.error('Error loading drug interactions:', error);
      throw error;
    }
  }

  /**
   * Load Treatment Protocols
   */
  async loadTreatmentProtocols() {
    try {
      this.setLoadingProgress('treatment-protocols', 0, 'Starting...');

      const protocols = this.getComprehensiveTreatmentProtocols();
      
      let processed = 0;
      const total = protocols.length;

      for (const protocol of protocols) {
        try {
          const existingProtocol = await Treatment.findOne({
            conditionName: protocol.conditionName,
            treatmentType: protocol.treatmentType
          });

          if (!existingProtocol) {
            await Treatment.create({
              conditionName: protocol.conditionName,
              treatmentType: protocol.treatmentType,
              description: protocol.description,
              medications: protocol.medications || [],
              dosageInstructions: protocol.dosageInstructions || [],
              duration: protocol.duration || 'Variable',
              sideEffects: protocol.sideEffects || [],
              contraindications: protocol.contraindications || [],
              monitoring: protocol.monitoring || [],
              alternatives: protocol.alternatives || [],
              effectivenessRate: protocol.effectivenessRate || 0.7,
              cost: protocol.cost || 'Moderate',
              guidelines: protocol.guidelines || 'Standard care',
              evidenceLevel: protocol.evidenceLevel || 'B',
              lastUpdated: new Date()
            });
          }

          processed++;
          this.setLoadingProgress('treatment-protocols', (processed / total) * 100, `Processed ${processed}/${total} protocols`);

        } catch (error) {
          console.error(`Error processing protocol for ${protocol.conditionName}:`, error);
        }
      }

      this.setLoadingProgress('treatment-protocols', 100, 'Completed');
      console.log(`Loaded ${processed} treatment protocols`);

    } catch (error) {
      console.error('Error loading treatment protocols:', error);
      throw error;
    }
  }

  /**
   * Load Symptom Mappings
   */
  async loadSymptomMappings() {
    try {
      console.log('Loading symptom mappings...');
      
      const mappings = this.getSymptomMappings();
      
      // Update existing conditions with symptom mappings
      for (const [condition, symptoms] of Object.entries(mappings)) {
        try {
          await MedicalKnowledge.findOneAndUpdate(
            { name: { $regex: condition, $options: 'i' } },
            { 
              $addToSet: { 
                symptoms: { $each: symptoms },
                keywords: { $each: symptoms }
              }
            },
            { upsert: false }
          );
        } catch (error) {
          console.error(`Error updating symptom mapping for ${condition}:`, error);
        }
      }

      console.log('Symptom mappings loaded successfully');
    } catch (error) {
      console.error('Error loading symptom mappings:', error);
    }
  }

  /**
   * Load External Medical Data Sources
   */
  async loadFromExternalSources() {
    try {
      // Load from FHIR if API key is available
      if (this.apiKeys.fhir) {
        await this.loadFromFHIR();
      }

      // Load from public medical datasets
      await this.loadPublicDatasets();

    } catch (error) {
      console.error('Error loading from external sources:', error);
    }
  }

  /**
   * Load from FHIR API
   */
  async loadFromFHIR() {
    try {
      console.log('Loading data from FHIR API...');
      
      // This is a placeholder for FHIR integration
      // In a real implementation, you would integrate with FHIR servers
      
      const fhirEndpoint = process.env.FHIR_ENDPOINT || 'https://hapi.fhir.org/baseR4';
      
      // Example: Load conditions from FHIR
      const response = await axios.get(`${fhirEndpoint}/Condition?_format=json&_count=100`, {
        headers: {
          'Accept': 'application/fhir+json'
        },
        timeout: 10000
      });

      if (response.data && response.data.entry) {
        for (const entry of response.data.entry) {
          const condition = entry.resource;
          if (condition && condition.code && condition.code.coding) {
            // Process FHIR condition data
            await this.processFHIRCondition(condition);
          }
        }
      }

      console.log('FHIR data loaded successfully');
    } catch (error) {
      console.error('Error loading from FHIR:', error);
    }
  }

  /**
   * Process FHIR Condition
   */
  async processFHIRCondition(fhirCondition) {
    try {
      const coding = fhirCondition.code.coding[0];
      const conditionName = coding.display || 'Unknown Condition';

      const existingCondition = await MedicalKnowledge.findOne({
        $or: [
          { name: conditionName },
          { 'icd10Codes': coding.code }
        ]
      });

      if (!existingCondition && conditionName !== 'Unknown Condition') {
        await MedicalKnowledge.create({
          name: conditionName,
          description: `Condition from FHIR: ${conditionName}`,
          category: this.categorizeFHIRCondition(coding.system),
          symptoms: [],
          icd10Codes: [coding.code],
          severity: 'moderate',
          urgency: 'routine',
          specialization: 'General Practice',
          lastUpdated: new Date()
        });
      }
    } catch (error) {
      console.error('Error processing FHIR condition:', error);
    }
  }

  /**
   * Load Public Medical Datasets
   */
  async loadPublicDatasets() {
    try {
      // Load ICD-10 codes if available
      await this.loadICD10Codes();
      
      // Load additional symptom data
      await this.loadSymptomDatabase();

    } catch (error) {
      console.error('Error loading public datasets:', error);
    }
  }

  /**
   * Load ICD-10 Codes
   */
  async loadICD10Codes() {
    try {
      console.log('Loading ICD-10 codes...');
      
      // This would typically load from a comprehensive ICD-10 dataset
      const icd10Codes = this.getICD10Codes();
      
      for (const code of icd10Codes) {
        try {
          await MedicalKnowledge.findOneAndUpdate(
            { name: { $regex: code.description, $options: 'i' } },
            { 
              $addToSet: { icd10Codes: code.code },
              $set: { 
                description: code.description,
                category: code.category || 'General'
              }
            },
            { upsert: true }
          );
        } catch (error) {
          console.error(`Error processing ICD-10 code ${code.code}:`, error);
        }
      }

      console.log('ICD-10 codes loaded successfully');
    } catch (error) {
      console.error('Error loading ICD-10 codes:', error);
    }
  }

  /**
   * Load Symptom Database
   */
  async loadSymptomDatabase() {
    try {
      console.log('Loading comprehensive symptom database...');
      
      const symptoms = this.getComprehensiveSymptomDatabase();
      
      for (const symptom of symptoms) {
        try {
          // Find conditions that might be related to this symptom
          const relatedConditions = await MedicalKnowledge.find({
            $or: [
              { symptoms: { $regex: symptom.name, $options: 'i' } },
              { keywords: { $regex: symptom.name, $options: 'i' } }
            ]
          });

          // Add symptom to related conditions
          for (const condition of relatedConditions) {
            await MedicalKnowledge.findByIdAndUpdate(
              condition._id,
              { 
                $addToSet: { 
                  symptoms: symptom.name,
                  keywords: { $each: symptom.aliases || [] }
                }
              }
            );
          }
        } catch (error) {
          console.error(`Error processing symptom ${symptom.name}:`, error);
        }
      }

      console.log('Symptom database loaded successfully');
    } catch (error) {
      console.error('Error loading symptom database:', error);
    }
  }

  /**
   * Update Medical Knowledge Base
   */
  async updateMedicalKnowledge(newData) {
    try {
      const { conditions, treatments, interactions, symptoms } = newData;

      if (conditions) {
        await this.updateConditions(conditions);
      }

      if (treatments) {
        await this.updateTreatments(treatments);
      }

      if (interactions) {
        await this.updateInteractions(interactions);
      }

      if (symptoms) {
        await this.updateSymptoms(symptoms);
      }

      return {
        success: true,
        message: 'Medical knowledge base updated successfully',
        timestamp: new Date()
      };

    } catch (error) {
      console.error('Error updating medical knowledge:', error);
      throw error;
    }
  }

  /**
   * Get Dataset Statistics
   */
  async getDatasetStatistics() {
    try {
      const stats = {
        medicalConditions: await MedicalKnowledge.countDocuments(),
        drugInteractions: await DrugInteraction.countDocuments(),
        treatmentProtocols: await Treatment.countDocuments(),
        treatmentOutcomes: await TreatmentOutcome.countDocuments(),
        lastUpdated: new Date(),
        categories: await this.getCategoryStatistics(),
        specializations: await this.getSpecializationStatistics()
      };

      return stats;
    } catch (error) {
      console.error('Error getting dataset statistics:', error);
      throw error;
    }
  }

  /**
   * Search Medical Knowledge
   */
  async searchMedicalKnowledge(query, options = {}) {
    try {
      const {
        category,
        specialization,
        severity,
        limit = 20,
        offset = 0
      } = options;

      let searchCriteria = {
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { symptoms: { $regex: query, $options: 'i' } },
          { keywords: { $regex: query, $options: 'i' } }
        ]
      };

      if (category) {
        searchCriteria.category = category;
      }

      if (specialization) {
        searchCriteria.specialization = specialization;
      }

      if (severity) {
        searchCriteria.severity = severity;
      }

      const results = await MedicalKnowledge.find(searchCriteria)
        .limit(limit)
        .skip(offset)
        .sort({ name: 1 });

      return {
        results,
        total: await MedicalKnowledge.countDocuments(searchCriteria),
        query,
        options
      };

    } catch (error) {
      console.error('Error searching medical knowledge:', error);
      throw error;
    }
  }

  /**
   * Export Medical Data
   */
  async exportMedicalData(format = 'json', categories = []) {
    try {
      let query = {};
      
      if (categories.length > 0) {
        query.category = { $in: categories };
      }

      const data = {
        conditions: await MedicalKnowledge.find(query),
        treatments: await Treatment.find({}),
        interactions: await DrugInteraction.find({}),
        exportDate: new Date(),
        format
      };

      if (format === 'csv') {
        return this.convertToCSV(data);
      }

      return data;
    } catch (error) {
      console.error('Error exporting medical data:', error);
      throw error;
    }
  }

  // Helper Methods

  /**
   * Set Loading Progress
   */
  setLoadingProgress(dataset, percentage, message) {
    this.loadingProgress.set(dataset, {
      percentage: Math.round(percentage),
      message,
      timestamp: new Date()
    });

    if (percentage % 10 === 0 || percentage === 100) {
      console.log(`${dataset}: ${percentage}% - ${message}`);
    }
  }

  /**
   * Get Loading Progress
   */
  getLoadingProgress(dataset) {
    return this.loadingProgress.get(dataset) || {
      percentage: 0,
      message: 'Not started',
      timestamp: null
    };
  }

  /**
   * Get Comprehensive Medical Conditions
   */
  getComprehensiveMedicalConditions() {
    return [
      // Cardiovascular Conditions
      {
        name: 'Hypertension',
        description: 'Persistently high blood pressure in the arteries',
        category: 'Cardiovascular',
        symptoms: ['headache', 'dizziness', 'blurred vision', 'shortness of breath'],
        causes: ['obesity', 'smoking', 'excessive salt intake', 'stress', 'genetics'],
        riskFactors: ['age over 65', 'family history', 'obesity', 'sedentary lifestyle'],
        treatments: ['ACE inhibitors', 'diuretics', 'lifestyle changes', 'diet modification'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Cardiology',
        prevalence: 'common',
        icd10Codes: ['I10'],
        keywords: ['high blood pressure', 'elevated BP']
      },
      {
        name: 'Myocardial Infarction',
        description: 'Heart attack caused by blocked blood flow to heart muscle',
        category: 'Cardiovascular',
        symptoms: ['chest pain', 'shortness of breath', 'nausea', 'sweating', 'arm pain'],
        causes: ['coronary artery disease', 'blood clot', 'plaque rupture'],
        riskFactors: ['smoking', 'high cholesterol', 'diabetes', 'hypertension'],
        treatments: ['thrombolytics', 'angioplasty', 'stent placement', 'aspirin'],
        severity: 'critical',
        urgency: 'emergency',
        specialization: 'Cardiology',
        prevalence: 'common',
        icd10Codes: ['I21'],
        keywords: ['heart attack', 'MI', 'coronary event']
      },

      // Respiratory Conditions
      {
        name: 'Asthma',
        description: 'Chronic respiratory condition causing airway inflammation',
        category: 'Respiratory',
        symptoms: ['wheezing', 'coughing', 'shortness of breath', 'chest tightness'],
        causes: ['allergens', 'environmental factors', 'genetics', 'infections'],
        riskFactors: ['family history', 'allergies', 'environmental exposure'],
        treatments: ['bronchodilators', 'corticosteroids', 'leukotriene modifiers'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Pulmonology',
        prevalence: 'common',
        icd10Codes: ['J45'],
        keywords: ['bronchial asthma', 'wheezing', 'respiratory distress']
      },
      {
        name: 'Pneumonia',
        description: 'Infection that inflames air sacs in one or both lungs',
        category: 'Respiratory',
        symptoms: ['cough', 'fever', 'chills', 'difficulty breathing', 'chest pain'],
        causes: ['bacteria', 'viruses', 'fungi', 'aspiration'],
        riskFactors: ['age over 65', 'chronic illness', 'weakened immune system'],
        treatments: ['antibiotics', 'antiviral medications', 'oxygen therapy'],
        severity: 'moderate',
        urgency: 'urgent',
        specialization: 'Pulmonology',
        prevalence: 'common',
        icd10Codes: ['J18'],
        keywords: ['lung infection', 'pneumonitis', 'chest infection']
      },

      // Endocrine Conditions
      {
        name: 'Type 2 Diabetes',
        description: 'Chronic condition affecting blood sugar regulation',
        category: 'Endocrine',
        symptoms: ['increased thirst', 'frequent urination', 'fatigue', 'blurred vision'],
        causes: ['insulin resistance', 'genetics', 'obesity', 'sedentary lifestyle'],
        riskFactors: ['obesity', 'age over 45', 'family history', 'sedentary lifestyle'],
        treatments: ['metformin', 'insulin', 'lifestyle changes', 'diet control'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Endocrinology',
        prevalence: 'common',
        icd10Codes: ['E11'],
        keywords: ['diabetes mellitus', 'high blood sugar', 'hyperglycemia']
      },
      {
        name: 'Hypothyroidism',
        description: 'Underactive thyroid gland producing insufficient hormones',
        category: 'Endocrine',
        symptoms: ['fatigue', 'weight gain', 'cold intolerance', 'dry skin', 'hair loss'],
        causes: ['autoimmune disease', 'thyroid surgery', 'radiation therapy'],
        riskFactors: ['female gender', 'age over 60', 'family history'],
        treatments: ['levothyroxine', 'hormone replacement therapy'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Endocrinology',
        prevalence: 'common',
        icd10Codes: ['E03'],
        keywords: ['underactive thyroid', 'thyroid deficiency']
      },

      // Gastrointestinal Conditions
      {
        name: 'Gastroesophageal Reflux Disease',
        description: 'GERD - chronic acid reflux causing heartburn and other symptoms',
        category: 'Gastrointestinal',
        symptoms: ['heartburn', 'acid reflux', 'chest pain', 'difficulty swallowing'],
        causes: ['hiatal hernia', 'obesity', 'pregnancy', 'certain foods'],
        riskFactors: ['obesity', 'smoking', 'pregnancy', 'certain medications'],
        treatments: ['proton pump inhibitors', 'H2 blockers', 'lifestyle changes'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Gastroenterology',
        prevalence: 'common',
        icd10Codes: ['K21'],
        keywords: ['GERD', 'acid reflux', 'heartburn']
      },
      {
        name: 'Irritable Bowel Syndrome',
        description: 'IBS - functional gastrointestinal disorder',
        category: 'Gastrointestinal',
        symptoms: ['abdominal pain', 'bloating', 'diarrhea', 'constipation', 'gas'],
        causes: ['stress', 'certain foods', 'hormonal changes', 'gut bacteria imbalance'],
        riskFactors: ['female gender', 'age under 50', 'family history', 'stress'],
        treatments: ['dietary changes', 'probiotics', 'antispasmodics', 'stress management'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Gastroenterology',
        prevalence: 'common',
        icd10Codes: ['K58'],
        keywords: ['IBS', 'functional bowel disorder']
      },

      // Neurological Conditions
      {
        name: 'Migraine',
        description: 'Recurring headache disorder with severe throbbing pain',
        category: 'Neurological',
        symptoms: ['severe headache', 'nausea', 'vomiting', 'sensitivity to light', 'aura'],
        causes: ['genetics', 'hormonal changes', 'triggers', 'stress'],
        riskFactors: ['female gender', 'family history', 'age 15-55'],
        treatments: ['triptans', 'NSAIDs', 'preventive medications', 'lifestyle changes'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Neurology',
        prevalence: 'common',
        icd10Codes: ['G43'],
        keywords: ['severe headache', 'migraine headache']
      },
      {
        name: 'Stroke',
        description: 'Interruption of blood supply to part of the brain',
        category: 'Neurological',
        symptoms: ['sudden weakness', 'speech difficulty', 'vision problems', 'severe headache'],
        causes: ['blood clot', 'bleeding in brain', 'blocked artery'],
        riskFactors: ['hypertension', 'diabetes', 'smoking', 'atrial fibrillation'],
        treatments: ['thrombolytics', 'anticoagulants', 'rehabilitation therapy'],
        severity: 'critical',
        urgency: 'emergency',
        specialization: 'Neurology',
        prevalence: 'uncommon',
        icd10Codes: ['I64'],
        keywords: ['cerebrovascular accident', 'CVA', 'brain attack']
      },

      // Mental Health Conditions
      {
        name: 'Major Depressive Disorder',
        description: 'Persistent feeling of sadness and loss of interest',
        category: 'Mental Health',
        symptoms: ['persistent sadness', 'loss of interest', 'fatigue', 'sleep disturbances'],
        causes: ['genetics', 'brain chemistry', 'trauma', 'medical conditions'],
        riskFactors: ['family history', 'trauma', 'chronic illness', 'substance abuse'],
        treatments: ['antidepressants', 'psychotherapy', 'lifestyle changes'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Psychiatry',
        prevalence: 'common',
        icd10Codes: ['F32', 'F33'],
        keywords: ['depression', 'clinical depression', 'mood disorder']
      },
      {
        name: 'Generalized Anxiety Disorder',
        description: 'Excessive, uncontrollable worry about various life aspects',
        category: 'Mental Health',
        symptoms: ['excessive worry', 'restlessness', 'fatigue', 'difficulty concentrating'],
        causes: ['genetics', 'brain chemistry', 'personality', 'life experiences'],
        riskFactors: ['family history', 'trauma', 'chronic illness', 'substance abuse'],
        treatments: ['anxiolytics', 'psychotherapy', 'relaxation techniques'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Psychiatry',
        prevalence: 'common',
        icd10Codes: ['F41.1'],
        keywords: ['anxiety', 'GAD', 'anxiety disorder']
      },

      // Musculoskeletal Conditions
      {
        name: 'Osteoarthritis',
        description: 'Degenerative joint disease causing cartilage breakdown',
        category: 'Musculoskeletal',
        symptoms: ['joint pain', 'stiffness', 'swelling', 'reduced range of motion'],
        causes: ['aging', 'wear and tear', 'genetics', 'previous injury'],
        riskFactors: ['age', 'obesity', 'joint injury', 'genetics'],
        treatments: ['NSAIDs', 'physical therapy', 'joint injections', 'surgery'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Rheumatology',
        prevalence: 'common',
        icd10Codes: ['M15-M19'],
        keywords: ['degenerative joint disease', 'arthritis']
      },
      {
        name: 'Rheumatoid Arthritis',
        description: 'Autoimmune inflammatory arthritis affecting joints',
        category: 'Musculoskeletal',
        symptoms: ['joint pain', 'swelling', 'morning stiffness', 'fatigue'],
        causes: ['autoimmune response', 'genetics', 'environmental factors'],
        riskFactors: ['female gender', 'age 40-60', 'family history', 'smoking'],
        treatments: ['DMARDs', 'biologics', 'corticosteroids', 'physical therapy'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Rheumatology',
        prevalence: 'uncommon',
        icd10Codes: ['M05', 'M06'],
        keywords: ['RA', 'inflammatory arthritis', 'autoimmune arthritis']
      },

      // Dermatological Conditions
      {
        name: 'Eczema',
        description: 'Atopic dermatitis causing inflamed, itchy skin',
        category: 'Dermatological',
        symptoms: ['itchy skin', 'red rash', 'dry skin', 'skin thickening'],
        causes: ['genetics', 'immune system', 'environmental triggers'],
        riskFactors: ['family history', 'allergies', 'asthma'],
        treatments: ['topical corticosteroids', 'moisturizers', 'antihistamines'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Dermatology',
        prevalence: 'common',
        icd10Codes: ['L20'],
        keywords: ['atopic dermatitis', 'allergic skin condition']
      },
      {
        name: 'Psoriasis',
        description: 'Autoimmune condition causing rapid skin cell production',
        category: 'Dermatological',
        symptoms: ['red patches', 'silvery scales', 'itching', 'burning'],
        causes: ['autoimmune response', 'genetics', 'environmental triggers'],
        riskFactors: ['family history', 'stress', 'infections', 'certain medications'],
        treatments: ['topical treatments', 'phototherapy', 'systemic medications'],
        severity: 'moderate',
        urgency: 'routine',
        specialization: 'Dermatology',
        prevalence: 'uncommon',
        icd10Codes: ['L40'],
        keywords: ['plaque psoriasis', 'autoimmune skin condition']
      },

      // Infectious Diseases
      {
        name: 'Influenza',
        description: 'Viral respiratory infection affecting nose, throat, and lungs',
        category: 'Infectious',
        symptoms: ['fever', 'cough', 'body aches', 'fatigue', 'sore throat'],
        causes: ['influenza virus', 'airborne transmission', 'contact transmission'],
        riskFactors: ['age extremes', 'chronic conditions', 'weakened immunity'],
        treatments: ['antiviral medications', 'rest', 'fluids', 'symptom management'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Internal Medicine',
        prevalence: 'common',
        icd10Codes: ['J09-J11'],
        keywords: ['flu', 'viral infection', 'respiratory virus']
      },
      {
        name: 'Urinary Tract Infection',
        description: 'Bacterial infection affecting the urinary system',
        category: 'Infectious',
        symptoms: ['painful urination', 'frequent urination', 'urgency', 'pelvic pain'],
        causes: ['bacterial infection', 'E. coli', 'poor hygiene'],
        riskFactors: ['female gender', 'sexual activity', 'certain birth control'],
        treatments: ['antibiotics', 'increased fluid intake', 'pain relievers'],
        severity: 'mild',
        urgency: 'routine',
        specialization: 'Urology',
        prevalence: 'common',
        icd10Codes: ['N39.0'],
        keywords: ['UTI', 'bladder infection', 'cystitis']
      }
    ];
  }

  /**
   * Get Comprehensive Drug Interactions
   */
  getComprehensiveDrugInteractions() {
    return [
      {
        drug1: 'Warfarin',
        drug2: 'Aspirin',
        severity: 'major',
        description: 'Increased risk of bleeding when used together',
        mechanism: 'Additive anticoagulant effects',
        clinicalSignificance: 'High',
        recommendation: 'Avoid combination or monitor closely for bleeding',
        documentation: 'Excellent',
        onset: 'Rapid',
        management: 'Monitor INR closely and watch for signs of bleeding'
      },
      {
        drug1: 'Metformin',
        drug2: 'Contrast Media',
        severity: 'major',
        description: 'Risk of lactic acidosis in patients with kidney dysfunction',
        mechanism: 'Contrast-induced nephropathy may impair metformin elimination',
        clinicalSignificance: 'High',
        recommendation: 'Discontinue metformin before contrast procedures',
        documentation: 'Good',
        onset: 'Delayed',
        management: 'Hold metformin 48 hours before and after contrast'
      },
      {
        drug1: 'ACE Inhibitors',
        drug2: 'Potassium Supplements',
        severity: 'moderate',
        description: 'Risk of hyperkalemia',
        mechanism: 'ACE inhibitors reduce potassium excretion',
        clinicalSignificance: 'Moderate',
        recommendation: 'Monitor serum potassium levels',
        documentation: 'Good',
        onset: 'Delayed',
        management: 'Regular monitoring of electrolytes'
      },
      {
        drug1: 'Digoxin',
        drug2: 'Amiodarone',
        severity: 'major',
        description: 'Increased digoxin levels leading to toxicity',
        mechanism: 'Amiodarone inhibits digoxin elimination',
        clinicalSignificance: 'High',
        recommendation: 'Reduce digoxin dose by 50%',
        documentation: 'Excellent',
        onset: 'Delayed',
        management: 'Monitor digoxin levels and reduce dose'
      },
      {
        drug1: 'Simvastatin',
        drug2: 'Clarithromycin',
        severity: 'major',
        description: 'Increased risk of myopathy and rhabdomyolysis',
        mechanism: 'CYP3A4 inhibition increases statin levels',
        clinicalSignificance: 'High',
        recommendation: 'Avoid combination or use alternative statin',
        documentation: 'Good',
        onset: 'Delayed',
        management: 'Discontinue statin during antibiotic course'
      },
      {
        drug1: 'Lithium',
        drug2: 'Thiazide Diuretics',
        severity: 'major',
        description: 'Increased lithium levels and toxicity risk',
        mechanism: 'Thiazides reduce lithium clearance',
        clinicalSignificance: 'High',
        recommendation: 'Monitor lithium levels closely',
        documentation: 'Excellent',
        onset: 'Delayed',
        management: 'Frequent lithium level monitoring and dose adjustment'
      },
      {
        drug1: 'Phenytoin',
                drug2: 'Fluconazole',
        severity: 'moderate',
        description: 'Increased phenytoin levels due to CYP2C9 inhibition',
        mechanism: 'Fluconazole inhibits phenytoin metabolism',
        clinicalSignificance: 'Moderate',
        recommendation: 'Monitor phenytoin levels and watch for toxicity',
        documentation: 'Good',
        onset: 'Delayed',
        management: 'Monitor phenytoin levels and adjust dose as needed'
      },
      {
        drug1: 'Clopidogrel',
        drug2: 'Omeprazole',
        severity: 'moderate',
        description: 'Reduced antiplatelet effect of clopidogrel',
        mechanism: 'Omeprazole inhibits CYP2C19-mediated activation of clopidogrel',
        clinicalSignificance: 'Moderate',
        recommendation: 'Use alternative PPI or H2 blocker',
        documentation: 'Good',
        onset: 'Delayed',
        management: 'Consider pantoprazole or H2 receptor antagonist instead'
      },
      {
        drug1: 'Albuterol',
        drug2: 'Propranolol',
        severity: 'moderate',
        description: 'Beta-blockers may antagonize bronchodilator effects',
        mechanism: 'Beta-adrenergic blockade opposes beta-2 agonist effects',
        clinicalSignificance: 'Moderate',
        recommendation: 'Use cardioselective beta-blocker if needed',
        documentation: 'Good',
        onset: 'Rapid',
        management: 'Monitor respiratory status and consider cardioselective alternatives'
      },
      {
        drug1: 'Insulin',
        drug2: 'Beta-blockers',
        severity: 'moderate',
        description: 'May mask hypoglycemic symptoms',
        mechanism: 'Beta-blockade reduces adrenergic symptoms of hypoglycemia',
        clinicalSignificance: 'Moderate',
        recommendation: 'Monitor blood glucose more frequently',
        documentation: 'Good',
        onset: 'Variable',
        management: 'Increased glucose monitoring and patient education'
      },
      {
        drug1: 'Theophylline',
        drug2: 'Ciprofloxacin',
        severity: 'moderate',
        description: 'Increased theophylline levels and toxicity risk',
        mechanism: 'Ciprofloxacin inhibits theophylline metabolism',
        clinicalSignificance: 'Moderate',
        recommendation: 'Monitor theophylline levels and reduce dose',
        documentation: 'Good',
        onset: 'Delayed',
        management: 'Reduce theophylline dose by 50% and monitor levels'
      },
      {
        drug1: 'Levothyroxine',
        drug2: 'Calcium Carbonate',
        severity: 'minor',
        description: 'Decreased absorption of levothyroxine',
        mechanism: 'Calcium forms insoluble complexes with levothyroxine',
        clinicalSignificance: 'Minor',
        recommendation: 'Separate administration by 4 hours',
        documentation: 'Good',
        onset: 'Rapid',
        management: 'Take levothyroxine on empty stomach, separate from calcium'
      },
      {
        drug1: 'Acetaminophen',
        drug2: 'Alcohol',
        severity: 'moderate',
        description: 'Increased risk of hepatotoxicity',
        mechanism: 'Alcohol enhances formation of toxic metabolites',
        clinicalSignificance: 'Moderate',
        recommendation: 'Avoid alcohol or reduce acetaminophen dose',
        documentation: 'Good',
        onset: 'Variable',
        management: 'Patient counseling about alcohol avoidance'
      },
      {
        drug1: 'Sildenafil',
        drug2: 'Nitrates',
        severity: 'contraindicated',
        description: 'Severe hypotension due to additive vasodilation',
        mechanism: 'Both drugs cause vasodilation through different pathways',
        clinicalSignificance: 'Very High',
        recommendation: 'Absolute contraindication',
        documentation: 'Excellent',
        onset: 'Rapid',
        management: 'Never use together - life-threatening hypotension'
      },
      {
        drug1: 'MAO Inhibitors',
        drug2: 'Selective Serotonin Reuptake Inhibitors',
        severity: 'contraindicated',
        description: 'Risk of serotonin syndrome',
        mechanism: 'Excessive serotonin accumulation',
        clinicalSignificance: 'Very High',
        recommendation: 'Allow 2-week washout period',
        documentation: 'Excellent',
        onset: 'Rapid',
        management: 'Never use concurrently - potentially fatal interaction'
      }
    ];
  }

  /**
   * Get Comprehensive Treatment Protocols
   */
  getComprehensiveTreatmentProtocols() {
    return [
      {
        conditionName: 'Hypertension',
        treatmentType: 'First-line Pharmacological',
        description: 'Initial antihypertensive therapy for stage 1-2 hypertension',
        medications: ['Lisinopril', 'Amlodipine', 'Hydrochlorothiazide'],
        dosageInstructions: [
          'Lisinopril 10mg daily, may increase to 40mg daily',
          'Amlodipine 5mg daily, may increase to 10mg daily',
          'HCTZ 25mg daily, maximum 50mg daily'
        ],
        duration: '6-12 months for initial trial',
        sideEffects: ['Dry cough (ACE inhibitors)', 'Ankle swelling (CCB)', 'Electrolyte imbalance (Diuretics)'],
        contraindications: ['Pregnancy (ACE-I)', 'Bilateral renal artery stenosis', 'Hyperkalemia'],
        monitoring: ['Blood pressure weekly initially', 'Renal function at 2 weeks', 'Electrolytes monthly'],
        effectivenessRate: 0.75,
        cost: 'Low',
        guidelines: 'ACC/AHA 2017 Guidelines',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Type 2 Diabetes',
        treatmentType: 'First-line Pharmacological',
        description: 'Initial therapy for newly diagnosed type 2 diabetes',
        medications: ['Metformin'],
        dosageInstructions: [
          'Metformin 500mg twice daily with meals, may increase to 1000mg twice daily'
        ],
        duration: 'Long-term therapy',
        sideEffects: ['GI upset', 'Diarrhea', 'Metallic taste', 'Lactic acidosis (rare)'],
        contraindications: ['eGFR <30 mL/min/1.73m²', 'Acute kidney injury', 'Severe heart failure'],
        monitoring: ['HbA1c every 3-6 months', 'Renal function annually', 'B12 levels annually'],
        effectivenessRate: 0.8,
        cost: 'Very Low',
        guidelines: 'ADA 2023 Standards',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Asthma',
        treatmentType: 'Step 1 Controller Therapy',
        description: 'Initial controller therapy for mild persistent asthma',
        medications: ['Low-dose Inhaled Corticosteroids', 'Short-acting Beta Agonists'],
        dosageInstructions: [
          'Fluticasone 88-176 mcg/day or equivalent',
          'Albuterol 2 puffs every 4-6 hours as needed'
        ],
        duration: 'Ongoing with regular assessment',
        sideEffects: ['Oral thrush', 'Hoarseness', 'Increased appetite'],
        contraindications: ['Hypersensitivity to components'],
        monitoring: ['Peak flow measurements', 'Symptom frequency', 'Exacerbation history'],
        effectivenessRate: 0.85,
        cost: 'Moderate',
        guidelines: 'GINA 2023 Guidelines',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Major Depressive Disorder',
        treatmentType: 'First-line Antidepressant',
        description: 'Initial pharmacological treatment for moderate to severe depression',
        medications: ['Sertraline', 'Escitalopram', 'Fluoxetine'],
        dosageInstructions: [
          'Sertraline 50mg daily, may increase to 200mg daily',
          'Escitalopram 10mg daily, may increase to 20mg daily',
          'Fluoxetine 20mg daily, may increase to 80mg daily'
        ],
        duration: '6-12 months for first episode, longer for recurrent episodes',
        sideEffects: ['Nausea', 'Sexual dysfunction', 'Sleep disturbance', 'Weight changes'],
        contraindications: ['MAO inhibitor use within 14 days', 'Uncontrolled angle-closure glaucoma'],
        monitoring: ['Suicidal ideation (especially first 8 weeks)', 'Response assessment at 4-6 weeks'],
        effectivenessRate: 0.65,
        cost: 'Low to Moderate',
        guidelines: 'APA Practice Guidelines',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Osteoarthritis',
        treatmentType: 'Non-pharmacological',
        description: 'First-line non-drug interventions for knee/hip osteoarthritis',
        medications: [],
        dosageInstructions: [],
        duration: 'Ongoing lifestyle modification',
        treatments: [
          'Weight loss if BMI >25',
          'Regular low-impact exercise',
          'Physical therapy',
          'Patient education'
        ],
        sideEffects: ['Minimal side effects'],
        monitoring: ['Pain and function scores', 'Weight monitoring', 'Activity tolerance'],
        effectivenessRate: 0.6,
        cost: 'Low to Moderate',
        guidelines: 'ACR/AF Guidelines 2019',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Gastroesophageal Reflux Disease',
        treatmentType: 'Proton Pump Inhibitor Therapy',
        description: 'Standard acid suppression therapy for GERD',
        medications: ['Omeprazole', 'Pantoprazole', 'Esomeprazole'],
        dosageInstructions: [
          'Omeprazole 20mg daily before breakfast',
          'Pantoprazole 40mg daily',
          'Esomeprazole 20mg daily'
        ],
        duration: '8-12 weeks initial trial, then as needed',
        sideEffects: ['Headache', 'Diarrhea', 'Increased infection risk', 'B12 deficiency (long-term)'],
        contraindications: ['Hypersensitivity', 'Concomitant clopidogrel (omeprazole)'],
        monitoring: ['Symptom response', 'Magnesium levels (long-term use)', 'Bone density'],
        effectivenessRate: 0.85,
        cost: 'Low to Moderate',
        guidelines: 'ACG Clinical Guidelines',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Migraine',
        treatmentType: 'Acute Treatment',
        description: 'First-line acute treatment for migraine attacks',
        medications: ['Sumatriptan', 'Ibuprofen', 'Acetaminophen'],
        dosageInstructions: [
          'Sumatriptan 25-100mg at onset, may repeat once after 2 hours',
          'Ibuprofen 400-600mg at onset',
          'Acetaminophen 1000mg at onset'
        ],
        duration: 'As needed for individual attacks',
        sideEffects: ['Chest tightness (triptans)', 'GI upset (NSAIDs)', 'Medication overuse headache'],
        contraindications: ['Cardiovascular disease (triptans)', 'Hemiplegic migraine'],
        monitoring: ['Attack frequency', 'Medication overuse', 'Response to treatment'],
        effectivenessRate: 0.7,
        cost: 'Moderate',
        guidelines: 'AHS Evidence Assessment',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Urinary Tract Infection',
        treatmentType: 'Antibiotic Therapy',
        description: 'Standard antibiotic treatment for uncomplicated cystitis',
        medications: ['Nitrofurantoin', 'Trimethoprim-Sulfamethoxazole', 'Fosfomycin'],
        dosageInstructions: [
          'Nitrofurantoin 100mg twice daily for 5-7 days',
          'TMP-SMX 160/800mg twice daily for 3 days',
          'Fosfomycin 3g single dose'
        ],
        duration: '3-7 days depending on agent',
        sideEffects: ['Nausea', 'Diarrhea', 'Allergic reactions', 'Pulmonary toxicity (nitrofurantoin)'],
        contraindications: ['Sulfa allergy (TMP-SMX)', 'G6PD deficiency', 'Renal impairment'],
        monitoring: ['Symptom resolution', 'Urine culture if no improvement'],
        effectivenessRate: 0.9,
        cost: 'Low',
        guidelines: 'IDSA Clinical Practice Guidelines',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Pneumonia',
        treatmentType: 'Outpatient Antibiotic Therapy',
        description: 'First-line treatment for community-acquired pneumonia (outpatient)',
        medications: ['Amoxicillin', 'Azithromycin', 'Doxycycline'],
        dosageInstructions: [
          'Amoxicillin 1g three times daily for 7-10 days',
          'Azithromycin 500mg day 1, then 250mg daily for 4 days',
          'Doxycycline 100mg twice daily for 7-10 days'
        ],
        duration: '5-10 days depending on agent',
        sideEffects: ['GI upset', 'Diarrhea', 'Photosensitivity (doxycycline)'],
        contraindications: ['Penicillin allergy (amoxicillin)', 'Pregnancy (doxycycline)'],
        monitoring: ['Clinical response', 'Oxygen saturation', 'Fever resolution'],
        effectivenessRate: 0.85,
        cost: 'Low to Moderate',
        guidelines: 'ATS/IDSA Guidelines',
        evidenceLevel: 'A'
      },
      {
        conditionName: 'Rheumatoid Arthritis',
        treatmentType: 'DMARD Therapy',
        description: 'First-line disease-modifying therapy for newly diagnosed RA',
        medications: ['Methotrexate', 'Folic Acid'],
        dosageInstructions: [
          'Methotrexate 15-25mg weekly (oral or subcutaneous)',
          'Folic acid 5mg weekly (day after methotrexate)'
        ],
        duration: 'Long-term therapy with regular monitoring',
        sideEffects: ['Nausea', 'Fatigue', 'Liver toxicity', 'Bone marrow suppression'],
        contraindications: ['Pregnancy', 'Severe liver disease', 'Significant renal impairment'],
        monitoring: ['CBC and liver function every 4-8 weeks', 'DAS28 score quarterly'],
        effectivenessRate: 0.7,
        cost: 'Low',
        guidelines: 'ACR/EULAR Recommendations',
        evidenceLevel: 'A'
      }
    ];
  }

  /**
   * Get Symptom Mappings
   */
  getSymptomMappings() {
    return {
      'Hypertension': ['headache', 'dizziness', 'blurred vision', 'nosebleeds', 'shortness of breath'],
      'Diabetes': ['increased thirst', 'frequent urination', 'extreme hunger', 'unexplained weight loss', 'fatigue', 'irritability', 'blurred vision'],
      'Asthma': ['wheezing', 'shortness of breath', 'chest tightness', 'coughing', 'difficulty breathing'],
      'Migraine': ['severe headache', 'nausea', 'vomiting', 'sensitivity to light', 'sensitivity to sound', 'aura'],
      'Depression': ['persistent sadness', 'loss of interest', 'fatigue', 'sleep disturbances', 'appetite changes', 'feelings of worthlessness'],
      'Anxiety': ['excessive worry', 'restlessness', 'fatigue', 'difficulty concentrating', 'irritability', 'sleep disturbances'],
      'GERD': ['heartburn', 'acid reflux', 'chest pain', 'difficulty swallowing', 'regurgitation', 'chronic cough'],
      'UTI': ['painful urination', 'frequent urination', 'urgency', 'cloudy urine', 'pelvic pain', 'fever'],
      'Pneumonia': ['cough', 'fever', 'shortness of breath', 'chest pain', 'fatigue', 'confusion'],
      'Influenza': ['fever', 'body aches', 'headache', 'fatigue', 'cough', 'sore throat'],
      'Osteoarthritis': ['joint pain', 'joint stiffness', 'swelling', 'reduced range of motion', 'joint tenderness'],
      'Rheumatoid Arthritis': ['joint pain', 'morning stiffness', 'swelling', 'fatigue', 'fever', 'weight loss']
    };
  }

  /**
   * Get ICD-10 Codes
   */
  getICD10Codes() {
    return [
      { code: 'I10', description: 'Essential hypertension', category: 'Cardiovascular' },
      { code: 'I21', description: 'Acute myocardial infarction', category: 'Cardiovascular' },
      { code: 'I25.10', description: 'Atherosclerotic heart disease', category: 'Cardiovascular' },
      { code: 'E11', description: 'Type 2 diabetes mellitus', category: 'Endocrine' },
      { code: 'E03.9', description: 'Hypothyroidism', category: 'Endocrine' },
      { code: 'J45', description: 'Asthma', category: 'Respiratory' },
      { code: 'J18.9', description: 'Pneumonia', category: 'Respiratory' },
      { code: 'J44.1', description: 'COPD with acute exacerbation', category: 'Respiratory' },
      { code: 'F32.9', description: 'Major depressive disorder', category: 'Mental Health' },
      { code: 'F41.1', description: 'Generalized anxiety disorder', category: 'Mental Health' },
      { code: 'G43.909', description: 'Migraine', category: 'Neurological' },
      { code: 'I64', description: 'Stroke', category: 'Neurological' },
      { code: 'M79.18', description: 'Myalgia', category: 'Musculoskeletal' },
      { code: 'M25.50', description: 'Joint pain', category: 'Musculoskeletal' },
      { code: 'K21.9', description: 'GERD', category: 'Gastrointestinal' },
      { code: 'K58.9', description: 'Irritable bowel syndrome', category: 'Gastrointestinal' },
      { code: 'N39.0', description: 'Urinary tract infection', category: 'Genitourinary' },
      { code: 'L20.9', description: 'Atopic dermatitis', category: 'Dermatological' },
      { code: 'L40.9', description: 'Psoriasis', category: 'Dermatological' },
      { code: 'J09.X9', description: 'Influenza', category: 'Infectious' }
    ];
  }

  /**
   * Get Comprehensive Symptom Database
   */
  getComprehensiveSymptomDatabase() {
    return [
      {
        name: 'headache',
        aliases: ['head pain', 'cephalgia', 'cranial pain'],
        category: 'neurological',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'chest pain',
        aliases: ['chest discomfort', 'chest tightness', 'thoracic pain'],
        category: 'cardiovascular',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'urgent'
      },
      {
        name: 'shortness of breath',
        aliases: ['dyspnea', 'breathlessness', 'difficulty breathing'],
        category: 'respiratory',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'urgent'
      },
      {
        name: 'abdominal pain',
        aliases: ['stomach pain', 'belly pain', 'abdominal discomfort'],
        category: 'gastrointestinal',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'nausea',
        aliases: ['feeling sick', 'queasy', 'upset stomach'],
        category: 'gastrointestinal',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'fatigue',
        aliases: ['tiredness', 'exhaustion', 'weakness'],
        category: 'general',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'dizziness',
        aliases: ['lightheadedness', 'vertigo', 'unsteady'],
        category: 'neurological',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'fever',
        aliases: ['high temperature', 'pyrexia', 'hyperthermia'],
        category: 'general',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'cough',
        aliases: ['coughing', 'tussis'],
        category: 'respiratory',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      },
      {
        name: 'joint pain',
        aliases: ['arthralgia', 'joint ache', 'joint discomfort'],
        category: 'musculoskeletal',
        severity: ['mild', 'moderate', 'severe'],
        urgency: 'routine'
      }
    ];
  }

  /**
   * Categorize FHIR Condition
   */
  categorizeFHIRCondition(system) {
    const categoryMap = {
      'http://hl7.org/fhir/sid/icd-10': 'General',
      'http://snomed.info/sct': 'SNOMED',
      'http://hl7.org/fhir/sid/icd-9-cm': 'Legacy'
    };

    return categoryMap[system] || 'Unknown';
  }

  /**
   * Update Conditions
   */
  async updateConditions(conditions) {
    for (const condition of conditions) {
      await MedicalKnowledge.findOneAndUpdate(
        { name: condition.name },
        condition,
        { upsert: true, new: true }
      );
    }
  }

  /**
   * Update Treatments
   */
  async updateTreatments(treatments) {
    for (const treatment of treatments) {
      await Treatment.findOneAndUpdate(
        { conditionName: treatment.conditionName, treatmentType: treatment.treatmentType },
        treatment,
        { upsert: true, new: true }
      );
    }
  }

  /**
   * Update Interactions
   */
  async updateInteractions(interactions) {
    for (const interaction of interactions) {
      await DrugInteraction.findOneAndUpdate(
        { drug1: interaction.drug1, drug2: interaction.drug2 },
        interaction,
        { upsert: true, new: true }
      );
    }
  }

  /**
   * Update Symptoms
   */
  async updateSymptoms(symptoms) {
    for (const [condition, symptomList] of Object.entries(symptoms)) {
      await MedicalKnowledge.findOneAndUpdate(
        { name: { $regex: condition, $options: 'i' } },
        { $addToSet: { symptoms: { $each: symptomList } } }
      );
    }
  }

  /**
   * Get Category Statistics
   */
  async getCategoryStatistics() {
    const stats = await MedicalKnowledge.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    return stats;
  }

  /**
   * Get Specialization Statistics
   */
  async getSpecializationStatistics() {
    const stats = await MedicalKnowledge.aggregate([
      {
        $group: {
          _id: '$specialization',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    return stats;
  }

  /**
   * Convert to CSV
   */
  convertToCSV(data) {
    // Implementation for CSV conversion
    const headers = ['Name', 'Category', 'Symptoms', 'Treatments', 'Severity'];
    const rows = [headers.join(',')];

    if (data.conditions) {
      for (const condition of data.conditions) {
        const row = [
          condition.name || '',
          condition.category || '',
          (condition.symptoms || []).join(';'),
          (condition.treatments || []).join(';'),
          condition.severity || ''
        ];
        rows.push(row.join(','));
      }
    }

    return rows.join('\n');
  }

  /**
   * Validate Dataset Integrity
   */
  async validateDatasetIntegrity() {
    try {
      const validationResults = {
        timestamp: new Date(),
        issues: [],
        statistics: {}
      };

      // Check for duplicate conditions
      const duplicates = await MedicalKnowledge.aggregate([
        {
          $group: {
            _id: '$name',
            count: { $sum: 1 },
            ids: { $push: '$_id' }
          }
        },
        {
          $match: {
            count: { $gt: 1 }
          }
        }
      ]);

      if (duplicates.length > 0) {
        validationResults.issues.push({
          type: 'duplicates',
          count: duplicates.length,
          items: duplicates
        });
      }

      // Check for conditions without symptoms
      const conditionsWithoutSymptoms = await MedicalKnowledge.countDocuments({
        $or: [
          { symptoms: { $exists: false } },
          { symptoms: { $size: 0 } }
        ]
      });

      if (conditionsWithoutSymptoms > 0) {
        validationResults.issues.push({
          type: 'missing_symptoms',
          count: conditionsWithoutSymptoms
        });
      }

      // Check for orphaned treatments
      const treatmentConditions = await Treatment.distinct('conditionName');
      const knownConditions = await MedicalKnowledge.distinct('name');
      const orphanedTreatments = treatmentConditions.filter(
        condition => !knownConditions.includes(condition)
      );

      if (orphanedTreatments.length > 0) {
        validationResults.issues.push({
          type: 'orphaned_treatments',
          count: orphanedTreatments.length,
          items: orphanedTreatments
        });
      }

      // Get overall statistics
      validationResults.statistics = await this.getDatasetStatistics();

      return validationResults;

    } catch (error) {
      console.error('Dataset validation error:', error);
      throw error;
    }
  }

  /**
   * Clean and Optimize Dataset
   */
  async cleanAndOptimizeDataset() {
    try {
      const cleanupResults = {
        timestamp: new Date(),
        actions: [],
        removedItems: 0,
        updatedItems: 0
      };

      // Remove duplicate conditions (keep the most recent)
      const duplicates = await MedicalKnowledge.aggregate([
        {
          $group: {
            _id: '$name',
            docs: { $push: '$$ROOT' },
            count: { $sum: 1 }
          }
        },
        {
          $match: {
            count: { $gt: 1 }
          }
        }
      ]);

      for (const duplicate of duplicates) {
        // Sort by lastUpdated and keep the most recent
        const sortedDocs = duplicate.docs.sort((a, b) => 
          new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0)
        );

        // Remove all but the first (most recent)
        for (let i = 1; i < sortedDocs.length; i++) {
          await MedicalKnowledge.findByIdAndDelete(sortedDocs[i]._id);
          cleanupResults.removedItems++;
        }
      }

      if (duplicates.length > 0) {
        cleanupResults.actions.push(`Removed ${duplicates.length} duplicate conditions`);
      }

      // Update conditions without categories
      const uncategorizedCount = await MedicalKnowledge.countDocuments({
        $or: [
          { category: { $exists: false } },
          { category: '' }
        ]
      });

      if (uncategorizedCount > 0) {
        await MedicalKnowledge.updateMany(
          {
            $or: [
              { category: { $exists: false } },
              { category: '' }
            ]
          },
          { 
            $set: { 
              category: 'General',
              lastUpdated: new Date()
            }
          }
        );

        cleanupResults.updatedItems += uncategorizedCount;
        cleanupResults.actions.push(`Updated ${uncategorizedCount} uncategorized conditions`);
      }

      // Add indexes for better performance
      await MedicalKnowledge.collection.createIndex({ name: 1 });
      await MedicalKnowledge.collection.createIndex({ category: 1 });
      await MedicalKnowledge.collection.createIndex({ symptoms: 1 });
      await DrugInteraction.collection.createIndex({ drug1: 1, drug2: 1 });
      await Treatment.collection.createIndex({ conditionName: 1 });

      cleanupResults.actions.push('Created database indexes for optimization');

      console.log('Dataset cleanup completed:', cleanupResults);
      return cleanupResults;

    } catch (error) {
      console.error('Dataset cleanup error:', error);
      throw error;
    }
  }

  /**
   * Get Service Status
   */
  getServiceStatus() {
    return {
      initialized: this.initialized,
      loadingProgress: Object.fromEntries(this.loadingProgress),
      datasetsPath: this.datasetsPath,
      availableAPIs: {
        fhir: !!this.apiKeys.fhir,
        mesh: !!this.apiKeys.mesh,
        rxnorm: !!this.apiKeys.rxnorm
      }
    };
  }
}

// Export singleton instance
const medicalDatasetService = new MedicalDatasetService();

module.exports = medicalDatasetService;
