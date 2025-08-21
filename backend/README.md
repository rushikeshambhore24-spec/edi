# LungAI - Medical AI Backend API

This folder contains the Python backend for the LungAI application. It uses **CheXNet**, a specialized medical AI model for chest X-ray and CT scan analysis, providing accurate lung cancer risk assessment.

## 🏥 Medical AI Features

- **CheXNet Model**: Specialized medical AI trained on chest imaging datasets
- **14 Medical Conditions**: Detects Atelectasis, Cardiomegaly, Consolidation, Edema, Effusion, Emphysema, Fibrosis, Hernia, Infiltration, Mass, Nodule, Pleural_Thickening, Pneumonia, Pneumothorax
- **Lung Cancer Risk Assessment**: Intelligent risk scoring based on medical findings
- **Professional Medical Analysis**: Hospital-grade diagnostic recommendations
- **Real-time Processing**: Fast medical image analysis with detailed results

## 🚀 Why CheXNet?

**CheXNet** is the industry standard for chest X-ray analysis:
- **Accuracy**: 0.94 AUC on pneumonia detection
- **Medical Training**: Trained on 112,120 chest X-rays
- **Clinical Validation**: Used in research hospitals worldwide
- **14 Condition Detection**: Comprehensive medical screening

## Setup

### Prerequisites

- Python 3.8 or higher
- pip package manager
- CUDA-compatible GPU (optional, for faster processing)

### Installation

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate a Python virtual environment:**
   ```bash
   # Create virtual environment
   python -m venv venv

   # Activate on Windows
   .\venv\Scripts\activate

   # Activate on macOS/Linux
   source venv/bin/activate
   ```

3. **Install the required packages:**
   ```bash
   pip install -r requirements.txt
   ```

   **Note**: PyTorch and medical libraries installation may take several minutes.

## Running the Medical AI Server

With your virtual environment activated, run the following command to start the medical AI server:

```bash
uvicorn main:app --reload
```

The server will be available at `http://127.0.0.1:8000`.

### Alternative Run Methods

You can also run the server directly using Python:
```bash
python main.py
```

Or with custom host/port:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## Medical AI Endpoints

### Health Check
- **GET** `/`: A health check endpoint to confirm the medical AI server is running.
  - Returns: `{"message": "LungAI Medical Backend API is running!", "status": "healthy", "model_type": "CheXNet (Medical AI)"}`

### Medical Analysis
- **POST** `/predict/`: The main medical analysis endpoint for lung cancer risk assessment.
  - **Input**: Upload a medical image file (.jpg, .png, .jpeg)
  - **Returns**: Comprehensive medical analysis with risk assessment:
    ```json
    {
      "analysis": {
        "risk_level": "High Risk|Moderate Risk|Low Risk",
        "risk_score": 85.5,
        "urgency": "Immediate|Follow-up|Routine",
        "recommendations": ["Medical advice..."],
        "detected_conditions": [{"condition": "Mass", "probability": 75.2}]
      },
      "medical_predictions": {
        "detected_conditions": [...],
        "all_conditions": [...]
      }
    }
    ```

## Medical AI Response Logic

The system provides intelligent medical risk assessment based on:

1. **High Risk**: When medical conditions like Mass, Nodule, Consolidation are detected with high probability (>70%)
2. **Moderate Risk**: When moderate conditions are detected or high-risk conditions with lower confidence
3. **Low Risk**: When no concerning medical conditions are detected

## Medical Conditions Detected

The CheXNet model can detect 14 medical conditions:

### High-Risk Conditions
- **Mass**: Potential tumor or growth
- **Nodule**: Small round growth
- **Consolidation**: Lung tissue filling with fluid
- **Infiltration**: Abnormal substance in lung tissue

### Moderate-Risk Conditions
- **Pneumonia**: Lung infection
- **Effusion**: Fluid around lungs
- **Pleural_Thickening**: Thickening of lung lining
- **Fibrosis**: Lung tissue scarring

### Other Conditions
- **Atelectasis**: Collapsed lung tissue
- **Cardiomegaly**: Enlarged heart
- **Edema**: Fluid retention
- **Emphysema**: Air sac damage
- **Hernia**: Organ protrusion
- **Pneumothorax**: Air between lung and chest wall

## Technical Details

- **Model**: CheXNet (DenseNet-121 architecture)
- **Medical Training**: ChestX-ray14 dataset (112,120 images)
- **Image Processing**: Medical-grade preprocessing and normalization
- **CORS**: Configured for `http://localhost:3000` (Next.js frontend)
- **Error Handling**: Comprehensive error handling for medical images
- **Logging**: Detailed logging for medical analysis and debugging

## Development

### Project Structure
```
backend/
├── main.py              # Main FastAPI application
├── medical_model.py     # CheXNet medical AI implementation
├── requirements.txt     # Python dependencies
├── .gitignore          # Git ignore rules
└── README.md           # This file
```

### Adding New Medical Features

To extend the medical AI:
1. Add new medical conditions to `medical_model.py`
2. Update risk assessment logic
3. Add new dependencies to `requirements.txt`
4. Update this README with new medical features

## Medical Disclaimer

**Important**: This system is for educational and demonstration purposes. While CheXNet is a validated medical AI model, it should not replace professional medical diagnosis. Always consult with qualified healthcare professionals for medical decisions.

## Performance

- **Model Loading**: ~30-60 seconds (first time)
- **Image Analysis**: ~2-5 seconds per image
- **Memory Usage**: ~2-4 GB RAM
- **GPU Acceleration**: Available with CUDA-compatible GPUs

## Troubleshooting

### Common Issues

1. **Model Loading Fails**: Ensure sufficient RAM (4GB+) and stable internet connection
2. **Medical Image Errors**: Verify uploaded file is a valid medical image
3. **CORS Issues**: Check that the frontend is running on `http://localhost:3000`
4. **CUDA Errors**: Install CPU-only PyTorch if GPU is not available

### Logs

The application provides detailed medical analysis logging. Check the console output for:
- Medical model loading status
- Medical image processing details
- Medical condition detection results
- Risk assessment calculations

## Security Notes

- This is a development setup with CORS configured for localhost
- For production deployment, configure CORS appropriately for your domain
- Consider implementing authentication and rate limiting for production use
- Medical data should be handled according to HIPAA regulations

## License

This project uses CheXNet, which is open source. Please refer to the main project license for usage terms.
