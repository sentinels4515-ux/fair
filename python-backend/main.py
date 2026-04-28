from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import pandas as pd
import io
import json

from fairness_logic import analyze_fairness, simulate_reweighing

app = FastAPI(
    title="FairSight AI Engine",
    description="Backend API for Fairness-as-a-Service",
    version="1.0.0"
)

# Allow CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AuditResponse(BaseModel):
    overallScore: float
    riskLevel: str
    riskDescription: str
    metrics: Dict[str, float]
    featureBiases: List[Dict[str, Any]]
    recommendations: List[Dict[str, Any]]
    timeline: List[Dict[str, Any]]

class SimulationRequest(BaseModel):
    interventionType: str
    intensity: float

@app.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    """Receives a CSV dataset and returns a preview or schema."""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
    
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
        return {
            "filename": file.filename,
            "rows": len(df),
            "columns": list(df.columns),
            "message": "Dataset successfully ingested and schema extracted."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process dataset: {str(e)}")

@app.post("/audit", response_model=AuditResponse)
async def run_fairness_audit(
    file: UploadFile = File(...),
    mapping: Optional[str] = Form(None)
):
    """Runs the core Fairlearn/AIF360 logic on the uploaded dataset with mapped columns."""
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
        
        parsed_mapping = {}
        if mapping:
            try:
                parsed_mapping = json.loads(mapping)
            except json.JSONDecodeError:
                raise HTTPException(status_code=400, detail="Invalid mapping JSON.")

        # Pass the dataset and mapping to the logic engine
        report = analyze_fairness(df, parsed_mapping)
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audit failed: {str(e)}")

@app.post("/simulate")
async def run_simulation(req: SimulationRequest):
    """Simulates What-If scenarios (e.g., Reweighing or Threshold Tuning)."""
    # Dummy integration
    result = simulate_reweighing(req.intensity)
    return result

@app.get("/health")
def health_check():
    return {"status": "operational", "engine": "FairSight Core v1.2"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
