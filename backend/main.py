import logging
import io
from typing import Dict, Any
import numpy as np
from PIL import Image
import tensorflow as tf
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import time
from medical_model import medical_processor

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="LungAI Backend API",
    description="Backend service for lung cancer analysis using CheXNet medical AI",
    version="2.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variable to store the loaded model
model_loaded = False
model_load_time = None

@app.on_event("startup")
async def load_model():
    """Load the CheXNet medical model on startup"""
    global model_loaded, model_load_time
    try:
        logger.info("Loading CheXNet medical model...")
        start_time = time.time()
        model_loaded = medical_processor.load_model()
        model_load_time = time.time() - start_time
        if model_loaded:
            logger.info(f"CheXNet medical model loaded successfully in {model_load_time:.2f} seconds!")
        else:
            logger.error("Failed to load CheXNet model")
    except Exception as e:
        logger.error(f"Failed to load model: {str(e)}")
        model_loaded = False
        model_load_time = None

def preprocess_image(file_contents: bytes):
    """
    Preprocess uploaded image for medical analysis
    
    Args:
        file_contents: Raw bytes of the uploaded image
        
    Returns:
        Preprocessed image tensor and original dimensions
        
    Raises:
        HTTPException: If image processing fails
    """
    try:
        # Use medical image processor
        image_tensor, original_dimensions = medical_processor.preprocess_medical_image(io.BytesIO(file_contents))
        return image_tensor, original_dimensions
        
    except Exception as e:
        logger.error(f"Medical image preprocessing failed: {str(e)}")
        raise HTTPException(status_code=400, detail="Invalid medical image file")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "LungAI Medical Backend API is running!", 
        "status": "healthy",
        "model_loaded": model_loaded,
        "model_type": "CheXNet (Medical AI)",
        "model_load_time": f"{model_load_time:.2f}s" if model_load_time else None
    }

@app.post("/predict/")
async def predict(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Predict lung cancer risk from uploaded CT scan image using medical AI
    
    Args:
        file: Uploaded image file
        
    Returns:
        JSON response with detailed medical analysis results
    """
    # Check if model is loaded
    if not model_loaded:
        logger.error("Medical model not loaded, cannot make predictions")
        raise HTTPException(status_code=500, detail="Medical model not available")
    
    # Validate file type
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        start_time = time.time()
        
        # Read file contents
        file_contents = await file.read()
        
        # Preprocess image for medical analysis
        image_tensor, original_dimensions = preprocess_image(file_contents)
        
        # Get medical predictions
        prediction_start = time.time()
        medical_predictions = medical_processor.analyze_medical_image(image_tensor)
        prediction_time = time.time() - prediction_start
        
        # Assess lung cancer risk
        risk_assessment = medical_processor.assess_lung_cancer_risk(medical_predictions)
        
        # Calculate processing times
        total_time = time.time() - start_time
        
        logger.info(f"Medical analysis completed: {risk_assessment['risk_level']} with {risk_assessment['confidence']}% confidence in {total_time:.2f}s")
        
        return {
            "analysis": risk_assessment,
            "medical_predictions": {
                "detected_conditions": risk_assessment["detected_conditions"],
                "all_conditions": [
                    {
                        "condition": condition,
                        "probability": round(prob * 100, 1)
                    }
                    for condition, prob in medical_predictions.items()
                ]
            },
            "image_info": {
                "original_dimensions": f"{original_dimensions[0]}x{original_dimensions[1]}",
                "processed_dimensions": "224x224",
                "file_size_mb": round(len(file_contents) / (1024 * 1024), 2)
            },
            "processing_info": {
                "total_time_ms": round(total_time * 1000, 0),
                "prediction_time_ms": round(prediction_time * 1000, 0),
                "model_load_time_s": round(model_load_time, 2) if model_load_time else None,
                "model_type": "CheXNet Medical AI"
            },
            "timestamp": time.time()
        }
        
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        logger.error(f"Medical prediction failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error during medical analysis")

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
