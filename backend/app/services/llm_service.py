
import httpx


OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:1.5b"


def generate_diagnosis(
    evidence: list[dict],
    hypotheses: list[dict],
    primary_hypothesis: dict | None,
) -> str:
    """
    Generate an evidence-grounded logistics diagnosis using Ollama.

    Deterministic hypothesis ranking remains authoritative.
    The LLM explains the evidence but cannot change the
    selected primary hypothesis or confidence scores.
    """

    if primary_hypothesis is None:
        primary_text = (
            "No hypothesis is sufficiently supported. "
            "The diagnosis must be INCONCLUSIVE."
        )
    else:
        primary_text = (
            f"{primary_hypothesis['name']} "
            f"(confidence: {primary_hypothesis['confidence']:.2f})"
        )

    prompt = f"""
You are an AI logistics operations analyst.

Analyze the supplied telemetry evidence and candidate hypotheses.

OBSERVED EVIDENCE:
{evidence}

CANDIDATE HYPOTHESES:
{hypotheses}

AUTHORITATIVE PRIMARY HYPOTHESIS:
{primary_text}

RULES:
1. Use only the supplied evidence.
2. Never invent equipment failures, events, or physical causes.
3. The authoritative primary hypothesis is already selected.
4. Never select a different primary hypothesis.
5. Never change or invent confidence scores.
6. Distinguish observed facts from possible explanations.
7. Mention contributing operational concerns only when supported.
8. If no hypothesis is supported, explicitly state INCONCLUSIVE.
9. Never claim that a physical root cause has been confirmed.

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

        if not isinstance(result, dict):
            raise RuntimeError(
                "Ollama returned an invalid response format."
            )

        diagnosis = result.get("response")

        if not isinstance(diagnosis, str) or not diagnosis.strip():
            raise RuntimeError(
                "Ollama returned an empty or invalid diagnosis."
            )

        return diagnosis.strip()

    except httpx.HTTPError as error:
        raise RuntimeError(
            f"Unable to communicate with Ollama: {error}"
        ) from error

    except ValueError as error:
        raise RuntimeError(
            "Ollama returned invalid JSON."
        ) from error
