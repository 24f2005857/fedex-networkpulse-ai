
import httpx


OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:1.5b"


def generate_diagnosis(
    evidence: list[dict],
    hypotheses: list[dict],
) -> str:
    """
    Generate an evidence-grounded logistics diagnosis using Ollama.
    """

    prompt = f"""
You are an AI logistics operations analyst.

Analyze the following observed telemetry evidence and hypotheses.

OBSERVED EVIDENCE:
{evidence}

CANDIDATE HYPOTHESES:
{hypotheses}

Instructions:
1. Use only the supplied evidence.
2. Do not invent equipment failures, events, or causes.
3. Clearly distinguish observed facts from possible explanations.
4. Identify the strongest supported hypothesis.
5. Mention important contributing operational concerns.
6. If evidence is insufficient, explicitly say so.
7. Do not claim a physical root cause has been confirmed.

Return a concise professional diagnosis in 3 to 5 sentences.
"""

    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": 0.1,
        },
    }

    try:
        response = httpx.post(
            OLLAMA_URL,
            json=payload,
            timeout=90.0,
        )
        response.raise_for_status()

        result = response.json()
        diagnosis = result.get("response", "").strip()

        if not diagnosis:
            raise RuntimeError(
                "Ollama returned an empty diagnosis."
            )

        return diagnosis

    except httpx.HTTPError as error:
        raise RuntimeError(
            f"Unable to communicate with Ollama: {error}"
        ) from error
