import re
from collections import Counter
from typing import List, Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(
    title="Job Tracker NLP Service",
    version="1.0.0",
    description="Lightweight JD keyword & skill extractor for resume tailoring.",
)

STOPWORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
    "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
    "between", "both", "but", "by", "can", "could", "did", "do", "does", "doing",
    "down", "during", "each", "few", "for", "from", "further", "had", "has", "have",
    "having", "he", "her", "here", "hers", "herself", "him", "himself", "his", "how",
    "i", "if", "in", "into", "is", "it", "its", "itself", "just", "me", "more", "most",
    "my", "myself", "no", "nor", "not", "now", "of", "off", "on", "once", "only", "or",
    "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she", "should",
    "so", "some", "such", "than", "that", "the", "their", "theirs", "them", "themselves",
    "then", "there", "these", "they", "this", "those", "through", "to", "too", "under",
    "until", "up", "very", "was", "we", "were", "what", "when", "where", "which", "while",
    "who", "whom", "why", "will", "with", "would", "you", "your", "yours", "yourself",
    "years", "experience", "work", "working", "team", "role", "job", "company", "strong",
    "using", "build", "building", "ability", "skills", "knowledge", "good", "required",
    "preferred", "plus", "looking", "candidate", "responsibilities", "requirements",
}

# Canonical display name -> list of lowercase aliases to match in text
SKILL_DICTIONARY = {
    "Python": ["python"],
    "Java": ["java"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript", "ts"],
    "C++": ["c++", "cpp"],
    "C#": ["c#", "csharp"],
    "Go": ["golang", "go"],
    "Rust": ["rust"],
    "React": ["react", "reactjs", "react.js"],
    "Next.js": ["next.js", "nextjs"],
    "Angular": ["angular"],
    "Vue.js": ["vue", "vue.js", "vuejs"],
    "Tailwind CSS": ["tailwind", "tailwindcss", "tailwind css"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3"],
    "Node.js": ["node.js", "nodejs", "node"],
    "NestJS": ["nestjs", "nest.js"],
    "Express": ["express", "expressjs", "express.js"],
    "FastAPI": ["fastapi"],
    "Django": ["django"],
    "Flask": ["flask"],
    "Spring Boot": ["spring boot", "springboot"],
    "SQL": ["sql"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MySQL": ["mysql"],
    "MongoDB": ["mongodb", "mongo"],
    "Redis": ["redis"],
    "Prisma": ["prisma"],
    "BullMQ": ["bullmq"],
    "GraphQL": ["graphql"],
    "REST API": ["rest", "rest api", "restful"],
    "Docker": ["docker"],
    "Kubernetes": ["kubernetes", "k8s"],
    "AWS": ["aws", "amazon web services"],
    "GCP": ["gcp", "google cloud"],
    "Azure": ["azure"],
    "Git": ["git", "github", "gitlab"],
    "CI/CD": ["ci/cd", "cicd", "github actions", "jenkins"],
    "Linux": ["linux"],
    "Microservices": ["microservices", "microservice"],
    "System Design": ["system design", "distributed systems"],
    "Kafka": ["kafka"],
    "RabbitMQ": ["rabbitmq"],
    "Jest": ["jest"],
    "Pytest": ["pytest"],
    "Agile": ["agile", "scrum"],
}


class ExtractRequest(BaseModel):
    jdText: str = Field(..., min_length=1, description="Job description text")
    resumeText: Optional[str] = Field(
        default=None, description="Optional resume text for skill gap matching"
    )


class ExtractResponse(BaseModel):
    keywords: List[str]
    skills: List[str]
    missingSkills: List[str]
    matchScore: int


def extract_skills(text: str) -> List[str]:
    lowered = text.lower()
    found: List[str] = []

    for canonical, aliases in SKILL_DICTIONARY.items():
        for alias in aliases:
            # Use non-alphanumeric boundary checks so C++, Node.js, CI/CD match accurately
            pattern = r"(?<![a-z0-9])" + re.escape(alias) + r"(?![a-z0-9])"
            if re.search(pattern, lowered):
                found.append(canonical)
                break

    return found


def extract_top_keywords(text: str, top_n: int = 15) -> List[str]:
    tokens = re.findall(r"[a-zA-Z][a-zA-Z0-9+#.-]{1,}", text.lower())
    filtered = [
        tok.strip(".-")
        for tok in tokens
        if tok.strip(".-") not in STOPWORDS and len(tok.strip(".-")) > 2
    ]
    counts = Counter(filtered)
    return [word for word, _ in counts.most_common(top_n)]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract-keywords", response_model=ExtractResponse)
def extract_keywords(payload: ExtractRequest):
    jd_skills = extract_skills(payload.jdText)
    jd_keywords = extract_top_keywords(payload.jdText, top_n=15)

    if not payload.resumeText or not payload.resumeText.strip():
        return ExtractResponse(
            keywords=jd_keywords,
            skills=jd_skills,
            missingSkills=jd_skills,
            matchScore=0,
        )

    resume_skills_set = set(extract_skills(payload.resumeText))

    if jd_skills:
        matched = [s for s in jd_skills if s in resume_skills_set]
        missing = [s for s in jd_skills if s not in resume_skills_set]
        score = round((len(matched) / len(jd_skills)) * 100)
    else:
        # Fallback if JD has no dictionary tech skills: compare top keywords
        resume_kw_set = set(extract_top_keywords(payload.resumeText, top_n=50))
        matched_kw = [k for k in jd_keywords if k in resume_kw_set]
        missing = []
        score = round((len(matched_kw) / len(jd_keywords)) * 100) if jd_keywords else 0

    return ExtractResponse(
        keywords=jd_keywords,
        skills=jd_skills,
        missingSkills=missing,
        matchScore=score,
    )
