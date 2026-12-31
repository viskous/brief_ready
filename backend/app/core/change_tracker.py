from app.schemas import BriefItem, BriefRecord, ChangeCheckResponse, ScopeChange


def _norm(value: str) -> str:
    return " ".join(value.split()).strip().casefold()


def detect_scope_changes(
    approved: BriefRecord,
    updated_items: list[BriefItem],
    updated_exclusions: list[BriefItem] | None = None,
) -> ChangeCheckResponse:
    """Compare updated brief items/exclusions against an approved brief version."""
    changes: list[ScopeChange] = []
    prev_by_cat = {item.category: item for item in approved.items}

    for new_item in updated_items:
        prev_item = prev_by_cat.get(new_item.category)
        new_val = new_item.value.strip()
        prev_val = prev_item.value.strip() if prev_item else ""

        if not prev_val and new_val:
            changes.append(
                ScopeChange(
                    change_type="added_scope",
                    category=new_item.category,
                    label=new_item.label,
                    previous_value="",
                    new_value=new_val,
                )
            )
        elif prev_val and new_val and _norm(prev_val) != _norm(new_val):
            changes.append(
                ScopeChange(
                    change_type="modified_scope",
                    category=new_item.category,
                    label=new_item.label,
                    previous_value=prev_val,
                    new_value=new_val,
                )
            )

    prev_exclusions = {_norm(e.value): e for e in approved.exclusions if e.value.strip()}
    new_exclusions_list = updated_exclusions or []
    new_exclusions = {_norm(e.value): e for e in new_exclusions_list if e.value.strip()}

    for key, exc in new_exclusions.items():
        if key not in prev_exclusions:
            changes.append(
                ScopeChange(
                    change_type="added_exclusion",
                    category=exc.category,
                    label=exc.label,
                    previous_value="",
                    new_value=exc.value.strip(),
                )
            )

    for key, exc in prev_exclusions.items():
        if key not in new_exclusions:
            changes.append(
                ScopeChange(
                    change_type="removed_exclusion",
                    category=exc.category,
                    label=exc.label,
                    previous_value=exc.value.strip(),
                    new_value="",
                )
            )

    return ChangeCheckResponse(
        brief_id=approved.id,
        brief_version=approved.version,
        has_changes=len(changes) > 0,
        changes=changes,
    )
