import os
import json
import requests
import re
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

def analyze_project(data):
    """
    Sends project data to OpenRouter AI for scoring and risk assessment.
    Returns a dictionary with score, breakdown, risk, and recommendation.
    """
    startup_name = data.get('startupName', 'Unnamed Venture')
    description = data.get('description', '')
    impact = data.get('climateImpact', '')
    funding = data.get('fundingRequired', 0)
    
    prompt = f"""
    Analyze this climate-tech startup project as a Senior VC Investment Committee Member (30 years exp).
    
    Startup Name: {startup_name}
    Short Pitch: {data.get('shortPitch', '')}
    Description: {description}
    Climate Impact: {impact}
    Funding Required: {funding}
    
    Perform a deep institutional audit and respond ONLY with a JSON object:
    {{
        "aiScore": integer (0-98),
        "shortPitch": "Refined elevator pitch if user's was weak (max 80 chars)",
        "scoreBreakdown": {{
            "impact": integer (0-20),
            "innovation": integer (0-20),
            "feasibility": integer (0-20),
            "scalability": integer (0-20),
            "market_fit": integer (0-20)
        }},
        "riskLevel": "Low" | "Medium" | "High",
        "riskFactors": ["Technical risk...", "Market risk...", "Regulatory risk..."],
        "recommendation": "Executive summary of the investment case (max 150 chars)",
        "investmentThesis": "2-3 sentence technical analysis of the competitive advantage.",
        "ventureAudit": {{
            "marketAnalysis": "Detailed view on total addressable market and competition.",
            "technicalFeasibility": "Assessment of the core technology stack and R&D path.",
            "impactVerifiability": "How reliably can the CO2/Environment metrics be tracked?"
        }},
        "projectedStats": {{
            "roi": "Percentage (e.g. 18%)",
            "paybackPeriod": "Years (e.g. 4.2 years)",
            "carbonOffset": "Tons per year (numeric estimate)"
        }}
    }}
    """
    
    try:
        response = requests.post(
            url="https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type": "application/json",
            },
            data=json.dumps({
                "model": "deepseek/deepseek-r1:free",
                "messages": [
                    {"role": "user", "content": prompt}
                ],
                "response_format": {"type": "json_object"}
            }),
            timeout=9
        )
        
        if response.status_code == 200:
            ai_data = response.json()
            content = ai_data['choices'][0]['message']['content']
            # Sometimes models include markdown formatting, strip it if present
            if content.startswith('```json'):
                content = re.sub(r'^```json\n|\n```$', '', content, flags=re.MULTILINE)
            return json.loads(content)
        else:
            print(f"OpenRouter API Error: {{response.status_code}} - {{response.text}}")
            return fallback_scoring(description, impact, funding)
            
    except Exception as e:
        print(f"AI Analysis Exception: {{e}}")
        return fallback_scoring(description, impact, funding)

def fallback_scoring(desc, impact, funding):
    """Basic keyword-based fallback if AI fails"""
    score = 75
    keywords = ['solar', 'wind', 'carbon', 'battery', 'hydrogen', 'renewable', 'agriculture', 'electric', 'waste', 'water']
    content = (desc + ' ' + impact).lower()
    for word in keywords:
        if word in content: score += 3
    
    score = min(score, 98)
    
    risk = 'Medium'
    try:
        val = float(funding)
        if val < 5000000: risk = 'Low'
        elif val > 50000000: risk = 'High'
    except: pass
    
    return {
        "aiScore": score,
        "shortPitch": desc[:80] + ("..." if len(desc) > 80 else ""),
        "scoreBreakdown": {
            "impact": min(score // 5, 20),
            "innovation": 15,
            "feasibility": 15,
            "scalability": 15,
            "market_fit": 15
        },
        "riskLevel": risk,
        "riskFactors": ["High capital intensity" if risk == "High" else "Standard operational risks"],
        "recommendation": "Project shows potential in climate-tech sector. Further due diligence recommended.",
        "investmentThesis": "Based on keyword analysis and funding requirements, this venture aligns with standard climate-tech operational profiles.",
        "ventureAudit": {
            "marketAnalysis": "Venture targets a high-growth sector with significant climate tailwinds. Competitive landscape is evolving.",
            "technicalFeasibility": "Approach uses established green-tech principles with potential for incremental innovation.",
            "impactVerifiability": "Impact is measurable through standard IoT or operational reporting logs."
        },
        "projectedStats": {
            "roi": "12-15%",
            "paybackPeriod": "5.5 years",
            "carbonOffset": "500"
        }
    }

