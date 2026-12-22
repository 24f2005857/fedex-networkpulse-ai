
import httpx


OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:1.5b"


def generate_diagnosis(
    evidence: list[dict],
    hypotheses: list[dict],
    primary_hypothesis: dict | None,
) -> str:
    """
    Generate an explanation grounded in deterministic evidence
    and hypothesis ranking.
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

OBSERVED EVIDENCE:
{evidence}

DETERMINISTIC HYPOTHESIS RANKING:
{hypotheses}

AUTHORITATIVE PRIMARY HYPOTHESIS:
{primary_text}

Instructions:
1. The authoritative primary hypothesis is already selected.
2. Never select a different primary hypothesis.
3. Never change or invent confidence scores.
4. Explain the observed evidence accurately.
5. Do not invent equipment failures, physical causes or events.
6. Clearly distinguish observed facts from possible explanations.
7. If no hypothesis is supported, state that the result is INCONCLUSIVE.
8. Do not claim a physical root cause has been confirmed.
9. Mention contributing concerns only when supported by the evidence.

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
