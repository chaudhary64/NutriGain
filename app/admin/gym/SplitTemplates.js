import { useState } from "react";
import { MUSCLE_GROUP_OPTIONS, WEEKDAYS } from "@/lib/constants";
import { icons } from "../AdminSection";

export default function SplitTemplates({ templates, onChange, notify }) {
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null); // {_id|null, name, description, days}
  const [savingTemplate, setSavingTemplate] = useState(false);

  const openNewTemplate = () => {
    setEditingTemplate({
      _id: null,
      name: "",
      description: "",
      isDefault: false,
      days: Object.fromEntries(WEEKDAYS.map((d) => [d, ["Rest Day"]])),
    });
    setShowTemplateForm(true);
  };

  const openEditTemplate = (tpl) => {
    setEditingTemplate({
      _id: tpl._id,
      name: tpl.name,
      description: tpl.description || "",
      isDefault: !!tpl.isDefault,
      days: Object.fromEntries(
        WEEKDAYS.map((d) => [
          d,
          tpl.days?.[d]?.length ? tpl.days[d] : ["Rest Day"],
        ]),
      ),
    });
    setShowTemplateForm(true);
  };

  const handleTemplateSubmit = async (e) => {
    e.preventDefault();
    if (!editingTemplate) return;
    setSavingTemplate(true);
    try {
      const payload = {
        name: editingTemplate.name,
        description: editingTemplate.description,
        isDefault: !!editingTemplate.isDefault,
        days: editingTemplate.days,
      };
      const res = await fetch(
        editingTemplate._id
          ? `/api/workout-templates/${editingTemplate._id}`
          : "/api/workout-templates",
        {
          method: editingTemplate._id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Failed to save template");
        return;
      }
      const wasEditing = !!editingTemplate._id;
      setShowTemplateForm(false);
      setEditingTemplate(null);
      await onChange();
      notify("ok", wasEditing ? "Template updated." : "Template created.");
    } catch (error) {
      console.error("Error saving template:", error);
      notify("err", "Failed to save template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (tpl) => {
    if (
      !window.confirm(
        `Delete the "${tpl.name}" template? Users who forked it keep their copy.`,
      )
    )
      return;
    try {
      const res = await fetch(`/api/workout-templates/${tpl._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        notify("err", data.error || "Failed to delete template");
        return;
      }
      await onChange();
      notify("ok", "Template deleted.");
    } catch (error) {
      console.error("Error deleting template:", error);
      notify("err", "Failed to delete template");
    }
  };

  const toggleTemplateDayGroup = (day, group) => {
    setEditingTemplate((prev) => {
      if (!prev) return prev;
      const current = prev.days[day] || [];
      let next;
      if (current.includes(group)) {
        next = current.filter((g) => g !== group);
        if (next.length === 0) next = ["Rest Day"];
      } else {
        next = [...current.filter((g) => g !== "Rest Day"), group].slice(0, 4);
      }
      return { ...prev, days: { ...prev.days, [day]: next } };
    });
  };

  return (
    <>
      <div
        id="templates"
        className="adm-sec"
        style={{ marginTop: 0, marginBottom: 18, scrollMarginTop: 24 }}
      >
        <div>
          <h2>Split templates</h2>
          <p>
            Curated training splits users can adopt, then customize freely —
            their fork is their own.
          </p>
        </div>
        {!showTemplateForm && (
          <button onClick={openNewTemplate} className="adm-btn">
            New template
          </button>
        )}
      </div>

      {!showTemplateForm && (
        <div style={{ display: "grid", gap: 14 }}>
          {templates.map((tpl) => (
            <div key={tpl._id} className="adm-card" style={{ padding: 18 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        letterSpacing: "-.02em",
                        color: "var(--t1)",
                        margin: 0,
                      }}
                    >
                      {tpl.name}
                    </h3>
                    {tpl.isDefault && (
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: 10,
                          fontWeight: 500,
                          letterSpacing: ".06em",
                          textTransform: "uppercase",
                          color: "var(--t2)",
                          background: "var(--sunken)",
                          border: "1px solid var(--line)",
                          padding: "3px 8px",
                          borderRadius: 6,
                        }}
                      >
                        Default
                      </span>
                    )}
                  </div>
                  {tpl.description && (
                    <p
                      style={{
                        fontSize: 12,
                        fontWeight: 400,
                        color: "var(--t2)",
                        margin: "3px 0 0",
                      }}
                    >
                      {tpl.description}
                    </p>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => openEditTemplate(tpl)}
                    className="adm-icon"
                    aria-label={`Edit ${tpl.name}`}
                  >
                    {icons.pencil}
                  </button>
                  <button
                    onClick={() => handleDeleteTemplate(tpl)}
                    className="adm-icon danger"
                    aria-label={`Delete ${tpl.name}`}
                  >
                    {icons.trash}
                  </button>
                </div>
              </div>
              <div className="adm-days" style={{ marginTop: 14 }}>
                {WEEKDAYS.map((day) => (
                  <div key={day} className="adm-day" style={{ padding: 10 }}>
                    <div className="adm-day-h">
                      <span>{day.substring(0, 3)}</span>
                    </div>
                    {(tpl.days?.[day] || []).length > 0 ? (
                      tpl.days[day].map((group, idx) => (
                        <span key={idx} className="adm-day-chip">
                          {group}
                        </span>
                      ))
                    ) : (
                      <div className="adm-day-rest">Rest</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="adm-empty">
              No templates yet — create one so users have a starting split.
            </div>
          )}
        </div>
      )}

      {/* Template Form */}
      {showTemplateForm && editingTemplate && (
        <form
          onSubmit={handleTemplateSubmit}
          className="adm-card adm-form"
          style={{ marginBottom: 24 }}
        >
          <div className="flex items-center justify-between mb-5">
            <h3>{editingTemplate._id ? "Edit template" : "New template"}</h3>
            <button
              type="button"
              onClick={() => {
                setShowTemplateForm(false);
                setEditingTemplate(null);
              }}
              className="adm-icon"
              aria-label="Close form"
            >
              {icons.x}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="adm-lbl" htmlFor="tpl-name">
                Template name
              </label>
              <input
                id="tpl-name"
                className="adm-in"
                value={editingTemplate.name}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    name: e.target.value,
                  })
                }
                placeholder="e.g. Push Pull Legs"
                maxLength={40}
                minLength={2}
                required
              />
            </div>
            <div>
              <label className="adm-lbl" htmlFor="tpl-desc">
                Description (optional)
              </label>
              <input
                id="tpl-desc"
                className="adm-in"
                value={editingTemplate.description}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    description: e.target.value,
                  })
                }
                placeholder="One line on who it's for"
                maxLength={140}
              />
            </div>
          </div>

          <label
            className={`adm-check ${editingTemplate.isDefault ? "on" : ""}`}
            style={{ marginTop: 16, width: "fit-content" }}
          >
            <input
              type="checkbox"
              checked={editingTemplate.isDefault}
              onChange={(e) =>
                setEditingTemplate({
                  ...editingTemplate,
                  isDefault: e.target.checked,
                })
              }
            />
            Set as default — new users start with this split
          </label>

          <div className="mt-5">
            <label className="adm-lbl">
              Weekly split — pick 1-4 muscle groups per day
            </label>
            <div className="adm-days">
              {WEEKDAYS.map((day) => (
                <div key={day} className="adm-day">
                  <div className="adm-day-h">
                    <span>{day.substring(0, 3)}</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 5,
                    }}
                  >
                    {MUSCLE_GROUP_OPTIONS.map((group) => {
                      const on = (editingTemplate.days[day] || []).includes(
                        group,
                      );
                      return (
                        <label
                          key={group}
                          className={`adm-check ${on ? "on" : ""}`}
                          style={{ padding: "7px 10px", fontSize: 12 }}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleTemplateDayGroup(day, group)}
                          />
                          {group}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setShowTemplateForm(false);
                setEditingTemplate(null);
              }}
              className="adm-ghost"
            >
              Cancel
            </button>
            <button type="submit" className="adm-btn" disabled={savingTemplate}>
              {savingTemplate
                ? "Saving…"
                : editingTemplate._id
                  ? "Update template"
                  : "Create template"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
