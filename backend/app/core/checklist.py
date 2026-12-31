from app.schemas import ChecklistItem

WEBSITE_CHECKLIST: list[ChecklistItem] = [
    ChecklistItem(
        id="project_type",
        label="Project Type",
        description="Type of website or product to build (e.g., landing page, portfolio, store).",
        required=True,
        default_question="What kind of website are you looking to build?",
    ),
    ChecklistItem(
        id="style",
        label="Visual Style",
        description="Look, feel, layout references, or brand guidelines.",
        required=True,
        default_question="Can you share two websites whose style you like?",
        vague_terms=["modern", "clean", "minimal", "sleek", "nice", "cool", "professional"],
    ),
    ChecklistItem(
        id="timeline",
        label="Timeline / Launch Date",
        description="Concrete delivery deadline or launch milestone.",
        required=True,
        default_question="What exact date must the website be live?",
        vague_terms=["quickly", "quick", "asap", "soon", "fast", "urgent", "rush"],
    ),
    ChecklistItem(
        id="pages_features",
        label="Pages & Features",
        description="Specific pages needed and key visitor actions or integrations.",
        required=True,
        default_question="Which pages do you need, and what should visitors be able to do?",
    ),
    ChecklistItem(
        id="content_assets",
        label="Text & Photos",
        description="Who supplies copywriting, images, branding, and logos.",
        required=True,
        default_question="Who will provide the text, logo, and photos?",
    ),
    ChecklistItem(
        id="completion_criteria",
        label="Completion Criteria",
        description="What counts as finished and ready for final client approval.",
        required=True,
        default_question="What must be true for you to consider the project finished?",
    ),
]

CHECKLISTS: dict[str, list[ChecklistItem]] = {
    "website": WEBSITE_CHECKLIST,
}


def get_checklist(project_type: str = "website") -> list[ChecklistItem]:
    key = project_type.strip().lower()
    if key not in CHECKLISTS:
        supported = ", ".join(sorted(CHECKLISTS.keys()))
        raise ValueError(f"Unsupported project_type '{project_type}'. Supported: {supported}")
    return CHECKLISTS[key]


def get_checklist_map(project_type: str = "website") -> dict[str, ChecklistItem]:
    return {item.id: item for item in get_checklist(project_type)}
