import torch
import torch.nn as nn
import torchvision.models as models
import torchvision.transforms as transforms
from PIL import Image
import numpy as np
import logging

logger = logging.getLogger(__name__)

class CheXNet(nn.Module):
    """
    CheXNet model for chest X-ray analysis
    Based on DenseNet-121 architecture
    """
    def __init__(self, num_classes=14):
        super(CheXNet, self).__init__()
        # Load pretrained DenseNet-121
        self.densenet = models.densenet121(pretrained=True)
        
        # Modify the classifier for medical classification
        num_features = self.densenet.classifier.in_features
        self.densenet.classifier = nn.Linear(num_features, num_classes)
        
    def forward(self, x):
        return self.densenet(x)

class MedicalImageProcessor:
    """
    Medical image processor for CT scans and X-rays
    """
    def __init__(self):
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        self.model = None
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], 
                               std=[0.229, 0.224, 0.225])
        ])
        
        # Medical conditions for chest imaging
        self.medical_conditions = [
            'Atelectasis', 'Cardiomegaly', 'Consolidation', 'Edema',
            'Effusion', 'Emphysema', 'Fibrosis', 'Hernia',
            'Infiltration', 'Mass', 'Nodule', 'Pleural_Thickening',
            'Pneumonia', 'Pneumothorax'
        ]
        
    def load_model(self):
        """Load the medical AI model"""
        try:
            logger.info("Loading CheXNet medical model...")
            self.model = CheXNet(num_classes=len(self.medical_conditions))
            self.model.to(self.device)
            self.model.eval()
            logger.info("CheXNet model loaded successfully!")
            return True
        except Exception as e:
            logger.error(f"Failed to load CheXNet model: {str(e)}")
            return False
    
    def preprocess_medical_image(self, image_bytes):
        """
        Preprocess medical image for analysis
        """
        try:
            # Open image
            image = Image.open(image_bytes).convert('RGB')
            
            # Apply medical image preprocessing
            processed_image = self.transform(image)
            processed_image = processed_image.unsqueeze(0).to(self.device)
            
            return processed_image, image.size
            
        except Exception as e:
            logger.error(f"Medical image preprocessing failed: {str(e)}")
            raise
    
    def analyze_medical_image(self, image_tensor):
        """
        Analyze medical image for lung conditions
        """
        try:
            with torch.no_grad():
                outputs = self.model(image_tensor)
                probabilities = torch.sigmoid(outputs)
                
            # Get predictions for each condition
            predictions = {}
            for i, condition in enumerate(self.medical_conditions):
                predictions[condition] = float(probabilities[0][i])
            
            return predictions
            
        except Exception as e:
            logger.error(f"Medical image analysis failed: {str(e)}")
            raise
    
    def assess_lung_cancer_risk(self, predictions):
        """
        Assess lung cancer risk based on medical predictions
        """
        # High-risk conditions
        high_risk_conditions = ['Mass', 'Nodule', 'Consolidation', 'Infiltration']
        
        # Moderate-risk conditions
        moderate_risk_conditions = ['Pneumonia', 'Effusion', 'Pleural_Thickening', 'Fibrosis']
        
        # Calculate risk scores
        high_risk_score = max([predictions.get(condition, 0) for condition in high_risk_conditions])
        moderate_risk_score = max([predictions.get(condition, 0) for condition in moderate_risk_conditions])
        
        # Determine overall risk
        if high_risk_score > 0.7:
            risk_level = "High Risk"
            risk_score = high_risk_score * 100
            urgency = "Immediate"
            color_code = "red"
            recommendations = [
                "Immediate consultation with a radiologist or oncologist required",
                "High probability of concerning findings detected",
                "Schedule follow-up imaging within 1-2 weeks",
                "Consider biopsy or further diagnostic procedures",
                "Monitor for any new symptoms or changes"
            ]
        elif high_risk_score > 0.4 or moderate_risk_score > 0.6:
            risk_level = "Moderate Risk"
            risk_score = max(high_risk_score, moderate_risk_score) * 100
            urgency = "Follow-up"
            color_code = "orange"
            recommendations = [
                "Follow-up imaging recommended within 2-4 weeks",
                "Consult with a pulmonologist or radiologist",
                "Monitor for any respiratory symptoms",
                "Consider additional diagnostic tests if symptoms persist"
            ]
        elif moderate_risk_score > 0.3:
            risk_level = "Low-Moderate Risk"
            risk_score = moderate_risk_score * 100
            urgency = "Follow-up"
            color_code = "yellow"
            recommendations = [
                "Routine follow-up imaging recommended",
                "Monitor for any respiratory symptoms",
                "Consult your doctor if symptoms worsen"
            ]
        else:
            risk_level = "Low Risk"
            risk_score = max(predictions.values()) * 100
            urgency = "Routine"
            color_code = "green"
            recommendations = [
                "No immediate concerns detected",
                "Continue with regular health monitoring",
                "Schedule routine follow-up as recommended by your doctor"
            ]
        
        return {
            "risk_level": risk_level,
            "risk_score": round(risk_score, 1),
            "urgency": urgency,
            "recommendations": recommendations,
            "color_code": color_code,
            "confidence": round(max(predictions.values()) * 100, 1),
            "detected_conditions": [
                {
                    "condition": condition,
                    "probability": round(prob * 100, 1)
                }
                for condition, prob in predictions.items()
                if prob > 0.1  # Only show conditions with >10% probability
            ]
        }

# Global instance
medical_processor = MedicalImageProcessor()
