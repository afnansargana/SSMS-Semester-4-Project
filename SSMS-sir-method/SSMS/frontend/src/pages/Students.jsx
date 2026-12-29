import axios from "axios";
import {
  getUser,
  errorText,
} from "../lib/auth";
// Ye file student records, project form aur add/edit/delete logic ko manage karti hai.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  useFieldArray,
  useForm,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  Download,
  Search,
  X,
  ChevronDown,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
const cnicSchema = z
  .string()
  .regex(
    /^\d{5}-?\d{7}-?\d$/,
    "Use 13 digits, e.g. 12345-1234567-1",
  );
const cellSchema = z
  .string()
  .refine(
    (value) =>
      /^[0-9+\-\s]+$/.test(value) &&
      value.replace(/\D/g, "").length >= 10 &&
      value.replace(/\D/g, "").length <= 15,
    "Enter a valid number",
  );
const memberSchema = z.object({
  roll_number: z
    .string()
    .trim()
    .min(1, "Required"),
  full_name: z
    .string()
    .trim()
    .min(2, "Required"),
  cnic: cnicSchema,
  cell_number: cellSchema,
  class_name: z.string().optional(),
  section: z.string().optional(),
  semester: z.string().optional(),
});
const blankMember = () => ({
  roll_number: "",
  full_name: "",
  cnic: "",
  cell_number: "",
  class_name: "",
  section: "",
  semester: "",
});
const TECHNOLOGY_OPTIONS = [
  {
    label: "Languages",
    items: [
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "C",
      "C++",
      "C#",
      "PHP",
      "Ruby",
      "Go",
      "Rust",
      "Kotlin",
      "Swift",
      "Dart",
    ],
  },
  {
    label: "Web & Frameworks",
    items: [
      "HTML",
      "CSS",
      "React",
      "Next.js",
      "Vue.js",
      "Angular",
      "Svelte",
      "Node.js",
      "Express.js",
      "Django",
      "Flask",
      "Laravel",
      "Spring Boot",
      ".NET",
      "Tailwind CSS",
      "Bootstrap",
    ],
  },
  {
    label: "Mobile & Data",
    items: [
      "Flutter",
      "React Native",
      "Pandas",
      "NumPy",
      "scikit-learn",
      "TensorFlow",
      "PyTorch",
    ],
  },
  {
    label: "Databases & Cloud",
    items: [
      "PostgreSQL",
      "MySQL",
      "SQLite",
      "MongoDB",
      "Firebase",
      "Supabase",
      "Redis",
      "AWS",
      "Microsoft Azure",
      "Google Cloud",
      "Docker",
      "Kubernetes",
    ],
  },
];
const PROJECT_CATEGORY_LABELS = {
  final_year_project: "Final Year Project",
  semester_project: "Semester Project",
};
function parseTechnologies(value) {
  const unique = new Map();
  String(value || "")
    .split(/[,;\n]/)
    .map((technology) => technology.trim())
    .filter(Boolean)
    .forEach((technology) => {
      const key = technology.toLowerCase();
      if (!unique.has(key))
        unique.set(key, technology);
    });
  return [...unique.values()];
}
function formatCnic(value) {
  const digits = String(value).replace(
    /\D/g,
    "",
  );
  if (digits.length <= 5) return digits;
  if (digits.length <= 12)
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}
function formatCellNumber(value) {
  const raw = String(value);
  if (raw.trimStart().startsWith("+"))
    return raw.replace(/[^\d+\-\s]/g, "");
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(
    () => URL.revokeObjectURL(url),
    0,
  );
}
function escapeXml(value) {
  return String(value ?? "")
    .replace(
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,
      "",
    )
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
function caretAfterDigits(value, digitCount) {
  if (!digitCount) return 0;
  let digits = 0;
  let index = 0;
  while (
    index < value.length &&
    digits < digitCount
  ) {
    if (/\d/.test(value[index])) digits++;
    index++;
  }
  return value[index] === "-"
    ? index + 1
    : index;
}
const optionalScore = z.preprocess(
  (value) =>
    value === "" ||
    value === null ||
    value === undefined
      ? undefined
      : Number(value),
  z
    .number()
    .finite()
    .min(0, "Cannot be negative")
    .optional(),
);
const schema = z
  .object({
    roll_number: z.string().min(1, "Required"),
    full_name: z.string().min(2, "Required"),
    cnic: cnicSchema,
    cell_number: cellSchema,
    class_name: z.string().optional(),
    section: z.string().optional(),
    semester: z.string().optional(),
    faculty: z.string().optional(),
    department: z.string().optional(),
    supervisor_assignment: z.enum([
      "unassigned",
      "assigned",
    ]),
    supervisor_name: z.string().optional(),
    title: z.string().min(3, "Required"),
    project_category: z
      .enum([
        "final_year_project",
        "semester_project",
      ])
      .optional(),
    group_name: z.string().optional(),
    technologies: z.string().optional(),
    grade: z.string().optional(),
    score: optionalScore,
    total_marks: optionalScore,
    description: z.string().optional(),
    status: z
      .string()
      .trim()
      .min(1, "Required"),
    project_type: z.enum([
      "individual",
      "group",
    ]),
    team_members: z.array(memberSchema),
    deadline: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (
      v.supervisor_assignment === "assigned" &&
      !v.supervisor_name?.trim()
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["supervisor_name"],
        message: "Enter supervisor name",
      });
    if (
      v.score !== undefined &&
      v.total_marks === undefined
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["total_marks"],
        message:
          "Enter total marks to calculate the result percentage",
      });
    if (
      v.total_marks !== undefined &&
      v.score === undefined
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["score"],
        message: "Enter the score obtained",
      });
    if (
      v.total_marks !== undefined &&
      v.total_marks <= 0
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["total_marks"],
        message:
          "Total marks must be greater than zero",
      });
    if (
      v.score !== undefined &&
      v.total_marks !== undefined &&
      v.score > v.total_marks
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["score"],
        message:
          "Score cannot exceed total marks",
      });
    if (
      v.project_type === "group" &&
      v.team_members.length < 1
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["team_members"],
        message:
          "A group needs at least two members including the group lead",
      });
    if (v.project_type === "group") {
      const rolls = [
        v.roll_number,
        ...v.team_members.map(
          (member) => member.roll_number,
        ),
      ].map((roll) =>
        roll.trim().toLowerCase(),
      );
      rolls.forEach((roll, i) => {
        if (rolls.indexOf(roll) !== i)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path:
              i === 0
                ? ["roll_number"]
                : [
                    "team_members",
                    i - 1,
                    "roll_number",
                  ],
            message:
              "Roll number must be unique within this group",
          });
      });
    }
  });
const PER = 8;
function Field({ label, error, children }) {
  return (
    <label className="block text-sm text-slate-300">
      {label}
      {children}
      {error && (
        <span className="text-xs text-rose-400">
          {error.message}
        </span>
      )}
    </label>
  );
}
function Form({
  student,
  onClose,
  classes,
  supervisors,
  institution,
  reload,
}) {
  const projectMetadataAvailable = true;
  const [err, setErr] = useState(null);
  const [
    supervisorSaving,
    setSupervisorSaving,
  ] = useState(false);
  const [
    supervisorMessage,
    setSupervisorMessage,
  ] = useState(null);
  const p = student?.projects?.[0];
  const { universityName, campusName } =
    institution;
  const savedMembers = (
    p?.team_members || []
  ).map((member) =>
    typeof member === "string"
      ? { ...blankMember(), full_name: member }
      : { ...blankMember(), ...member },
  );
  const [memberCount, setMemberCount] =
    useState(
      Math.max(2, savedMembers.length + 1),
    );
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      roll_number: student?.roll_number,
      full_name: student?.full_name,
      cnic: student?.cnic,
      cell_number: student?.cell_number,
      class_name: student?.classes?.name || "",
      section: student?.section || "",
      semester: student?.semester || "",
      faculty: student?.faculty || "",
      department: student?.department || "",
      supervisor_assignment:
        student?.supervisor_id
          ? "assigned"
          : "unassigned",
      supervisor_name:
        student?.supervisors?.name || "",
      title: p?.title,
      project_category:
        p?.project_category ||
        (student ? "" : "semester_project"),
      group_name: p?.group_name || "",
      technologies: (
        p?.technologies || []
      ).join(", "),
      grade: p?.grade || "",
      score: p?.score ?? "",
      total_marks: p?.total_marks ?? "",
      description: p?.description,
      status: p?.status || "pending",
      project_type:
        p?.project_type || "individual",
      team_members: savedMembers.length
        ? savedMembers
        : p?.project_type === "group"
          ? [blankMember()]
          : [],
      deadline: p?.deadline || "",
    },
  });
  const { fields, append, remove } =
    useFieldArray({
      control,
      name: "team_members",
    });
  const supervisorAssignment = watch(
    "supervisor_assignment",
  );
  const supervisorNameValue = watch(
    "supervisor_name",
  );
  const projectType = watch("project_type");
  const groupClass = watch("class_name");
  const groupSection = watch("section");
  const groupSemester = watch("semester");
  const scoreValue = watch("score");
  const totalMarksValue = watch("total_marks");
  const technologiesValue = watch(
    "technologies",
  );
  const selectedTechnologies =
    parseTechnologies(technologiesValue);
  const calculatedProgress =
    scoreValue !== "" &&
    scoreValue !== undefined &&
    Number(totalMarksValue) > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (Number(scoreValue) /
              Number(totalMarksValue)) *
              100,
          ),
        )
      : null;
  const projectTypeInput = register(
    "project_type",
  );
  const maskedInput = (
    name,
    formatter,
    maxLength,
  ) => {
    const field = register(name);
    return {
      ...field,
      maxLength,
      inputMode: name.endsWith("cnic")
        ? "numeric"
        : "tel",
      onChange: (event) => {
        const raw = event.target.value;
        const caret =
          event.target.selectionStart ??
          raw.length;
        const digitsBeforeCaret = raw
          .slice(0, caret)
          .replace(/\D/g, "").length;
        const internationalNumber =
          name.endsWith("cell_number") &&
          raw.trimStart().startsWith("+");
        event.target.value = formatter(raw);
        field.onChange(event);
        const position = internationalNumber
          ? Math.min(
              caret,
              event.target.value.length,
            )
          : caretAfterDigits(
              event.target.value,
              digitsBeforeCaret,
            );
        event.target.setSelectionRange(
          position,
          position,
        );
      },
    };
  };
  const toggleTechnology = (technology) => {
    const isSelected =
      selectedTechnologies.some(
        (item) =>
          item.toLowerCase() ===
          technology.toLowerCase(),
      );
    const next = isSelected
      ? selectedTechnologies.filter(
          (item) =>
            item.toLowerCase() !==
            technology.toLowerCase(),
        )
      : [...selectedTechnologies, technology];
    setValue("technologies", next.join(", "), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };
  const saveSupervisorOnly = async () => {
    setSupervisorMessage(null);
    if (!student?.id) {
      setSupervisorMessage({
        type: "error",
        text: "Save this student before updating the supervisor.",
      });
      return;
    }
    if (
      supervisorAssignment === "assigned" &&
      (!supervisorNameValue?.trim() ||
        supervisorNameValue.trim().length < 2)
    ) {
      setSupervisorMessage({
        type: "error",
        text: "Enter a supervisor name with at least 2 characters.",
      });
      return;
    }
    setSupervisorSaving(true);
    try {
      await axios.patch(
        `/students/${student.id}/supervisor`,
        {
          assignment: supervisorAssignment,
          name: supervisorNameValue,
        },
      );
      await reload();
      setSupervisorMessage({
        type: "success",
        text: "Supervisor updated for this student/group only.",
      });
    } catch (error) {
      setSupervisorMessage({
        type: "error",
        text: errorText(error),
      });
    }
    setSupervisorSaving(false);
  };
  const submit = async (v) => {
    const {
      title,
      project_category,
      group_name,
      technologies,
      grade,
      score,
      total_marks,
      description,
      status,
      deadline,
      project_type,
      team_members,
      ...rest
    } = v;
    const cleanMembers = (members) =>
      members.map((member) => ({
        ...Object.fromEntries(
          Object.entries(member).map(
            ([key, value]) => [
              key,
              typeof value === "string"
                ? value.trim()
                : value,
            ],
          ),
        ),
        class_name: rest.class_name || "",
        section: rest.section || "",
        semester: rest.semester || "",
        faculty: rest.faculty || "",
        department: rest.department || "",
      }));
    const technologyList =
      parseTechnologies(technologies);
    const hasMetadata =
      technologyList.length ||
      project_category ||
      group_name?.trim() ||
      grade?.trim() ||
      score !== undefined ||
      total_marks !== undefined;
    if (
      projectMetadataAvailable !== true &&
      (hasMetadata ||
        project_type === "group" ||
        rest.faculty?.trim() ||
        rest.department?.trim())
    ) {
      setErr(
        "Run the latest institution and project metadata migrations before saving faculty, department, project category, group details, marks or technologies.",
      );
      return;
    }
    const progress =
      score !== undefined &&
      total_marks !== undefined &&
      total_marks > 0
        ? Math.min(
            100,
            Math.max(
              0,
              (score / total_marks) * 100,
            ),
          )
        : 0;
    const projectData = {
      title,
      description,
      status,
      progress,
      deadline: deadline || null,
    };
    if (projectMetadataAvailable === true)
      Object.assign(projectData, {
        project_type,
        project_category:
          project_category || null,
        team_members:
          project_type === "group"
            ? cleanMembers(team_members)
            : [],
        group_name:
          project_type === "group"
            ? group_name?.trim() || null
            : null,
        technologies: technologyList,
        grade: grade?.trim() || null,
        score: score ?? null,
        total_marks: total_marks ?? null,
      });
    try {
      await axios.post("/students", {
        id: student?.id,
        student: { ...rest },
        project: projectData,
      });
      await reload();
      onClose();
    } catch (error) {
      setErr(errorText(error));
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4 overflow-auto">
      <form
        onSubmit={handleSubmit(submit)}
        className="glass bg-navy/95 w-full max-w-2xl p-6 grid sm:grid-cols-2 gap-3"
      >
        <div className="sm:col-span-2 flex justify-between">
          <h2 className="text-lg font-bold">
            {student
              ? "Edit student"
              : "Add student"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        {projectType === "group" && (
          <div className="sm:col-span-2 rounded-xl border border-cyan-300/30 bg-cyan-300/5 p-3">
            <p className="text-sm font-semibold text-cyan-200">
              Group roster · Member 1 (group
              lead)
            </p>
            <p className="text-xs text-slate-400">
              This student and the numbered
              members below are saved as one
              group project.
            </p>
          </div>
        )}
        <Field
          label={
            projectType === "group"
              ? "Member 1 roll number"
              : "Roll number"
          }
          error={errors.roll_number}
        >
          <input
            className="inp"
            {...register("roll_number")}
          />
        </Field>
        <Field
          label={
            projectType === "group"
              ? "Member 1 full name"
              : "Full name"
          }
          error={errors.full_name}
        >
          <input
            className="inp"
            {...register("full_name")}
          />
        </Field>
        <Field label="CNIC" error={errors.cnic}>
          <input
            className="inp"
            placeholder="12345-1234567-1"
            {...maskedInput(
              "cnic",
              formatCnic,
              20,
            )}
          />
        </Field>
        <Field
          label="Cell number"
          error={errors.cell_number}
        >
          <input
            className="inp"
            placeholder="0300-78990987"
            {...maskedInput(
              "cell_number",
              formatCellNumber,
              20,
            )}
          />
        </Field>
        <Field label="Class">
          <input
            className="inp"
            list="class-options"
            placeholder="Type or choose a class"
            {...register("class_name")}
          />
          <datalist id="class-options">
            {classes.map((c) => (
              <option
                key={c.id}
                value={c.name}
              />
            ))}
          </datalist>
        </Field>
        <Field label="Section">
          <input
            className="inp"
            placeholder="Enter section (e.g. A)"
            {...register("section")}
          />
        </Field>
        <Field label="Semester">
          <input
            className="inp"
            list="semester-options"
            placeholder="Type or choose semester 1–8"
            {...register("semester")}
          />
          <datalist id="semester-options">
            {Array.from(
              { length: 8 },
              (_, i) => (
                <option
                  key={i + 1}
                  value={String(i + 1)}
                />
              ),
            )}
          </datalist>
        </Field>
        <Field label="Faculty">
          <input
            className="inp"
            placeholder="Enter faculty name"
            {...register("faculty")}
          />
        </Field>
        <Field label="Department">
          <input
            className="inp"
            placeholder="Enter department name"
            {...register("department")}
          />
        </Field>
        <div className="sm:col-span-2 grid gap-3 rounded-lg border border-white/10 bg-slate-950/25 p-3 sm:grid-cols-2 text-xs text-slate-400">
          <p>
            <span className="text-slate-300">
              University:
            </span>{" "}
            {universityName}
          </p>
          <p>
            <span className="text-slate-300">
              Campus:
            </span>{" "}
            {campusName}
          </p>
          <p className="sm:col-span-2">
            University and campus are managed
            once in the Admin Panel and apply to
            all records.
          </p>
        </div>
        <Field
          label={
            projectType === "group"
              ? "Group supervisor assignment"
              : "Supervisor assignment"
          }
        >
          <select
            className="inp"
            {...register(
              "supervisor_assignment",
            )}
          >
            <option value="unassigned">
              Unassigned
            </option>
            <option value="assigned">
              Assigned
            </option>
          </select>
        </Field>
        {supervisorAssignment ===
          "assigned" && (
          <>
            <Field
              label={
                projectType === "group"
                  ? "Supervisor for this group"
                  : "Supervisor for this student"
              }
              error={errors.supervisor_name}
            >
              <input
                className="inp"
                list="supervisor-options"
                placeholder="Type or choose a supervisor"
                {...register("supervisor_name")}
              />
              <datalist id="supervisor-options">
                {supervisors.map((c) => (
                  <option
                    key={c.id}
                    value={c.name}
                  />
                ))}
              </datalist>
            </Field>
            <p className="sm:col-span-2 -mt-2 text-xs text-slate-500">
              Use “Update supervisor only” to
              save just this supervisor change;
              other students stay unchanged.
            </p>
          </>
        )}
        {supervisorAssignment ===
          "unassigned" && (
          <p className="sm:col-span-2 -mt-2 text-xs text-slate-500">
            Choose Assigned to select a
            supervisor, or update this
            student/group to Unassigned.
          </p>
        )}
        {student && (
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn"
              onClick={saveSupervisorOnly}
              disabled={supervisorSaving}
            >
              {supervisorSaving
                ? "Updating supervisor…"
                : "Update supervisor only"}
            </button>
            {supervisorMessage && (
              <span
                className={`text-xs ${supervisorMessage.type === "success" ? "text-emerald-300" : "text-rose-400"}`}
                role="status"
              >
                {supervisorMessage.text}
              </span>
            )}
          </div>
        )}
        <Field
          label={
            projectType === "group"
              ? "Shared project title"
              : "Project title"
          }
          error={errors.title}
        >
          <input
            className="inp"
            {...register("title")}
          />
        </Field>
        <Field label="Project category">
          <select
            className="inp"
            {...register("project_category")}
          >
            <option value="">
              Select project category
            </option>
            <option value="final_year_project">
              Final Year Project
            </option>
            <option value="semester_project">
              Semester Project
            </option>
          </select>
        </Field>
        {projectType === "group" && (
          <Field label="Group name (optional)">
            <input
              className="inp"
              placeholder="e.g. Team Alpha"
              {...register("group_name")}
            />
          </Field>
        )}
        <fieldset className="sm:col-span-2 rounded-xl border border-blue-300/15 bg-slate-950/25 p-3">
          <legend className="px-1 text-sm text-slate-300">
            Project technologies
          </legend>
          <p className="mb-3 text-xs text-slate-400">
            Tick any options or type your own.
            Use commas or a new line to separate
            manual entries.
          </p>
          <div className="space-y-3">
            {TECHNOLOGY_OPTIONS.map((group) => (
              <div key={group.label}>
                <h4 className="mb-1.5 text-xs font-semibold text-cyan-200">
                  {group.label}
                </h4>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {group.items.map(
                    (technology) => (
                      <label
                        key={technology}
                        className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/[0.05]"
                      >
                        <input
                          type="checkbox"
                          className="accent-cyan-400"
                          checked={selectedTechnologies.some(
                            (item) =>
                              item.toLowerCase() ===
                              technology.toLowerCase(),
                          )}
                          onChange={() =>
                            toggleTechnology(
                              technology,
                            )
                          }
                        />
                        {technology}
                      </label>
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
          <Field label="Add other technologies (comma or new-line separated)">
            <textarea
              rows={2}
              className="inp mt-1"
              placeholder={
                "e.g. Redis, Vite\nCustom framework"
              }
              {...register("technologies")}
            />
          </Field>
          <p className="mt-1 text-xs text-slate-500">
            {selectedTechnologies.length}{" "}
            selected/entered
          </p>
        </fieldset>
        <Field
          label={
            projectType === "group"
              ? "Shared project status"
              : "Status"
          }
          error={errors.status}
        >
          <input
            className="inp"
            list="status-options"
            placeholder="Type or choose a status"
            {...register("status")}
          />
          <datalist id="status-options">
            <option value="pending" />
            <option value="in_progress" />
            <option value="completed" />
          </datalist>
        </Field>
        <Field label="Project type">
          <select
            className="inp"
            {...projectTypeInput}
            onChange={(e) => {
              projectTypeInput.onChange(e);
              if (
                e.target.value === "group" &&
                !fields.length
              ) {
                append(blankMember());
                setMemberCount(2);
              } else if (
                e.target.value ===
                  "individual" &&
                fields.length
              ) {
                for (
                  let i = fields.length - 1;
                  i >= 0;
                  i--
                )
                  remove(i);
                setMemberCount(2);
              }
            }}
          >
            <option value="individual">
              Individual
            </option>
            <option value="group">Group</option>
          </select>
        </Field>
        <div className="sm:col-span-2 rounded-lg border border-amber-300/20 bg-amber-300/[0.04] p-3">
          <h3 className="text-sm font-semibold text-amber-200">
            Results & Positions
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Result percentage and positions are
            calculated from score ÷ total marks.
            Grade is shown as entered and is not
            converted to a percentage.
          </p>
        </div>
        <Field
          label="Grade (optional)"
          error={errors.grade}
        >
          <input
            className="inp"
            placeholder="e.g. A, A+, B"
            {...register("grade")}
          />
        </Field>
        <Field
          label="Score (optional)"
          error={errors.score}
        >
          <input
            type="number"
            min="0"
            step="any"
            className="inp"
            placeholder="Marks obtained"
            {...register("score")}
          />
        </Field>
        <Field
          label="Total marks (optional)"
          error={errors.total_marks}
        >
          <input
            type="number"
            min="0"
            step="any"
            className="inp"
            placeholder="Maximum marks"
            {...register("total_marks")}
          />
        </Field>
        <p className="sm:col-span-2 text-xs text-cyan-200">
          {calculatedProgress === null
            ? "Enter both marks values to calculate progress and include this result in Positions."
            : `Automatic result progress: ${calculatedProgress.toFixed(1)}%`}
        </p>
        {projectMetadataAvailable === false && (
          <p className="sm:col-span-2 text-xs text-amber-300">
            Apply the project metadata migration
            before saving group names, grades,
            marks or technologies.
          </p>
        )}
        {projectType === "group" && (
          <section className="sm:col-span-2 space-y-3 rounded-xl border border-violet-300/25 bg-violet-300/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-violet-200">
                  Group members
                </h3>
                <p className="text-xs text-slate-400">
                  One group project · shared
                  supervisor, title and status
                </p>
                <p className="mt-1 text-xs text-cyan-200">
                  All members inherit the lead’s
                  class, section, semester,
                  faculty and department:{" "}
                  {groupClass || "—"} ·{" "}
                  {groupSection || "—"} ·
                  Semester{" "}
                  {groupSemester || "—"}
                </p>
              </div>
              <label className="text-sm text-slate-300">
                Total members
                <input
                  type="number"
                  min="2"
                  className="inp mt-1 w-28"
                  value={memberCount}
                  onChange={(e) =>
                    setMemberCount(
                      e.target.value,
                    )
                  }
                  onBlur={() => {
                    const count = Math.max(
                      2,
                      Number(memberCount) || 2,
                    );
                    setMemberCount(count);
                    const extraMembers =
                      count - 1;
                    if (
                      extraMembers >
                      fields.length
                    )
                      for (
                        let i = fields.length;
                        i < extraMembers;
                        i++
                      )
                        append(blankMember());
                    else
                      for (
                        let i =
                          fields.length - 1;
                        i >= extraMembers;
                        i--
                      )
                        remove(i);
                  }}
                />
              </label>
            </div>
            {fields.map((field, i) => (
              <div
                key={field.id}
                className="grid gap-3 rounded-lg border border-white/10 bg-slate-950/30 p-3 sm:grid-cols-2"
              >
                <h4 className="sm:col-span-2 text-sm font-semibold text-cyan-200">
                  Group member {i + 2}
                </h4>
                <Field
                  label="Roll number"
                  error={
                    errors.team_members?.[i]
                      ?.roll_number
                  }
                >
                  <input
                    className="inp"
                    {...register(
                      `team_members.${i}.roll_number`,
                    )}
                  />
                </Field>
                <Field
                  label="Full name"
                  error={
                    errors.team_members?.[i]
                      ?.full_name
                  }
                >
                  <input
                    className="inp"
                    {...register(
                      `team_members.${i}.full_name`,
                    )}
                  />
                </Field>
                <Field
                  label="CNIC"
                  error={
                    errors.team_members?.[i]
                      ?.cnic
                  }
                >
                  <input
                    className="inp"
                    placeholder="12345-1234567-1"
                    {...maskedInput(
                      `team_members.${i}.cnic`,
                      formatCnic,
                      20,
                    )}
                  />
                </Field>
                <Field
                  label="Cell number"
                  error={
                    errors.team_members?.[i]
                      ?.cell_number
                  }
                >
                  <input
                    className="inp"
                    placeholder="0300-78990987"
                    {...maskedInput(
                      `team_members.${i}.cell_number`,
                      formatCellNumber,
                      20,
                    )}
                  />
                </Field>
              </div>
            ))}
          </section>
        )}
        <Field label="Deadline">
          <input
            type="date"
            className="inp"
            {...register("deadline")}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <textarea
              rows={3}
              className="inp"
              {...register("description")}
            />
          </Field>
        </div>
        {err && (
          <p
            className="sm:col-span-2 text-rose-400 text-sm"
            role="alert"
          >
            {err}
          </p>
        )}
        <div className="sm:col-span-2 flex justify-end gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="btn"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Saving…"
              : "Save student"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Students() {
  const [items, setItems] = useState([]);
  const [classes, setClasses] = useState([]);
  const [supervisors, setSupervisors] =
    useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [institution, setInstitution] =
    useState({
      universityName:
        "The Islamia University Of Bhawalpur",
      campusName: "Baghdadul - Jaded Campus",
    });
  const isAdmin = getUser()?.role === "admin";

  // Students aur dropdown lists backend se load karta hai
  const loadData = async () => {
    try {
      const students =
        await axios.get("/students");
      const lookups =
        await axios.get("/lookups");
      setItems(students.data);
      setClasses(lookups.data.classes);
      setSupervisors(lookups.data.supervisors);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
    setLoading(false);
  };
  const reload = async () => {
    await loadData();
    window.dispatchEvent(
      new Event("data-changed"),
    );
  };
  const handleDelete = async (id) => {
    try {
      await axios.delete(`/students/${id}`);
      await reload();
    } catch (err) {
      setError(errorText(err));
    }
  };
  const studentSearchRef = useRef(null);
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(
      () => searchParams.get("search") || "",
    ),
    [cls, setCls] = useState(""),
    [sort, setSort] = useState("full_name"),
    [page, setPage] = useState(1),
    [edit, setEdit] = useState(null);
  const [exportOpen, setExportOpen] =
      useState(false),
    [exportError, setExportError] =
      useState("");
  useEffect(() => {
    loadData();
    axios
      .get("/institution")
      .then((res) =>
        setInstitution({
          universityName:
            res.data.university_name,
          campusName: res.data.campus_name,
        }),
      )
      .catch((err) => console.log(err));
  }, []);
  useEffect(() => {
    setQ(searchParams.get("search") || "");
    setPage(1);
  }, [searchParams]);
  const rowGroups = useMemo(
    () =>
      items
        .filter((student) => {
          const project = student.projects?.[0];
          const members = (
            project?.team_members || []
          )
            .map((member) =>
              typeof member === "string"
                ? member
                : `${member.roll_number || ""} ${member.full_name || ""} ${member.cnic || ""} ${member.cell_number || ""}`,
            )
            .join(" ");
          const searchable =
            `${student.full_name || ""} ${student.roll_number || ""} ${student.cnic || ""} ${student.cell_number || ""} ${student.faculty || ""} ${student.department || ""} ${project?.title || ""} ${project?.group_name || ""} ${project?.project_category || ""} ${members}`.toLowerCase();
          return (
            (!cls ||
              student.class_id === cls) &&
            searchable.includes(q.toLowerCase())
          );
        })
        .sort((a, b) =>
          String(a[sort] ?? "").localeCompare(
            String(b[sort] ?? ""),
          ),
        )
        .map((student) => {
          const project = student.projects?.[0];
          const lead = {
            ...student,
            parent: student,
            project,
            rowType: "lead",
            rowKey: `${student.id}-lead`,
          };
          if (project?.project_type !== "group")
            return [lead];
          const members = (
            project.team_members || []
          ).map((member, index) => ({
            ...student,
            ...(typeof member === "string"
              ? { full_name: member }
              : member),
            faculty:
              (typeof member === "string"
                ? ""
                : member.faculty) ||
              student.faculty,
            department:
              (typeof member === "string"
                ? ""
                : member.department) ||
              student.department,
            parent: student,
            project,
            rowType: "member",
            memberNumber: index + 2,
            rowKey: `${student.id}-member-${index}`,
          }));
          return [lead, ...members];
        }),
    [items, q, cls, sort],
  );
  const rows = rowGroups.flat();
  const pages = Math.max(
    1,
    Math.ceil(rowGroups.length / PER),
  );
  const view = rowGroups
    .slice((page - 1) * PER, page * PER)
    .flat();
  const firstRowNumber = rowGroups
    .slice(0, (page - 1) * PER)
    .reduce(
      (count, group) => count + group.length,
      0,
    );
  const exportHeaders = [
    "No.",
    "Roll",
    "Name",
    "CNIC",
    "Cell",
    "University",
    "Campus",
    "Faculty",
    "Department",
    "Class",
    "Section",
    "Semester",
    "Supervisor",
    "Project",
    "Project category",
    "Group name",
    "Technologies",
    "Grade",
    "Score",
    "Total marks",
    "Project type",
    "Group role",
    "Status",
  ];
  const exportRows = rows.map((row, index) => {
    const project = row.project;
    const groupRole =
      project?.project_type === "group"
        ? row.rowType === "member"
          ? `Member No# ${String(row.memberNumber).padStart(2, "0")} · Group Member`
          : "Member No# 01 · Group Leader"
        : "Individual";
    return [
      index + 1,
      row.roll_number,
      row.full_name,
      row.cnic,
      row.cell_number,
      institution.universityName,
      institution.campusName,
      row.faculty,
      row.department,
      row.classes?.name,
      row.section,
      row.semester,
      row.supervisors?.name,
      project?.title,
      PROJECT_CATEGORY_LABELS[
        project?.project_category
      ] || "",
      project?.group_name,
      (project?.technologies || []).join("; "),
      project?.grade,
      project?.score,
      project?.total_marks,
      project?.project_type || "individual",
      groupRole,
      project?.status,
    ].map((value) => String(value ?? ""));
  });
  const exportCsv = () => {
    const esc = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;
    downloadBlob(
      new Blob(
        [
          [exportHeaders, ...exportRows]
            .map((record) =>
              record.map(esc).join(","),
            )
            .join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
      "students.csv",
    );
  };
  const exportExcel = () => {
    const xmlRows = [
      exportHeaders,
      ...exportRows,
    ]
      .map(
        (record, rowIndex) =>
          `<Row>${record
            .map((value, columnIndex) => {
              const isNumber =
                rowIndex > 0 &&
                (columnIndex === 18 ||
                  columnIndex === 19) &&
                value.trim() !== "" &&
                Number.isFinite(Number(value));
              const cellValue = isNumber
                ? String(Number(value))
                : value;
              const type = isNumber
                ? "Number"
                : "String";
              return `<Cell ss:StyleID="${rowIndex === 0 ? "Header" : "Data"}"><Data ss:Type="${type}">${escapeXml(cellValue)}</Data></Cell>`;
            })
            .join("")}</Row>`,
      )
      .join("");
    const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="#D9EAF7" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center"/></Style><Style ss:ID="Data"><Alignment ss:Horizontal="Center"/></Style></Styles><Worksheet ss:Name="Students"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
    downloadBlob(
      new Blob([xml], {
        type: "application/vnd.ms-excel;charset=utf-8",
      }),
      "students.xls",
    );
  };
  const exportWord = async () => {
    const {
      Document,
      HeadingLevel,
      PageOrientation,
      Paragraph,
      Packer,
      Table,
      TableCell,
      TableRow,
      TextRun,
      WidthType,
    } = await import("docx");
    const createCell = (value, bold = false) =>
      new TableCell({
        children: [
          new Paragraph({
            alignment: "center",
            children: [
              new TextRun({
                text: String(value ?? ""),
                bold,
                size: 14,
              }),
            ],
          }),
        ],
        margins: {
          top: 50,
          bottom: 50,
          left: 50,
          right: 50,
        },
      });
    const table = new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      rows: [
        new TableRow({
          children: exportHeaders.map(
            (header) =>
              createCell(header, true),
          ),
        }),
        ...exportRows.map(
          (record) =>
            new TableRow({
              children: record.map((value) =>
                createCell(value),
              ),
            }),
        ),
      ],
    });
    const document = new Document({
      sections: [
        {
          properties: {
            page: {
              size: {
                orientation:
                  PageOrientation.LANDSCAPE,
                width: 16838,
                height: 11906,
              },
              margin: {
                top: 500,
                right: 500,
                bottom: 500,
                left: 500,
              },
            },
          },
          children: [
            new Paragraph({
              text: "Student Records",
              heading: HeadingLevel.HEADING_1,
            }),
            table,
          ],
        },
      ],
    });
    downloadBlob(
      await Packer.toBlob(document),
      "students.docx",
    );
  };
  const exportPdf = () => {
    return Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]).then(
      ([{ jsPDF }, { default: autoTable }]) => {
        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "pt",
          format: "a3",
        });
        pdf.setFontSize(16);
        pdf.text("Student Records", 24, 28);
        autoTable(pdf, {
          head: [exportHeaders],
          body: exportRows,
          startY: 40,
          margin: {
            left: 18,
            right: 18,
            top: 18,
            bottom: 24,
          },
          styles: {
            fontSize: 6,
            cellPadding: 2,
            overflow: "linebreak",
            halign: "center",
            valign: "middle",
          },
          headStyles: {
            fillColor: [30, 64, 110],
            textColor: [255, 255, 255],
          },
          horizontalPageBreak: true,
          horizontalPageBreakRepeat: [0, 1],
        });
        pdf.save("students.pdf");
      },
    );
  };
  const runExport = async (action) => {
    setExportError("");
    try {
      await action();
      setExportOpen(false);
    } catch (exportFailure) {
      setExportError(
        `Export failed: ${exportFailure.message || "Unexpected error."}`,
      );
    }
  };
  const del = (s) =>
    window.confirm(
      `Delete ${s.full_name} and their project${s.projects?.[0]?.project_type === "group" ? " and group roster" : ""}?`,
    ) && handleDelete(s.id);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <h1 className="text-2xl font-bold">
          Students
        </h1>
        <div className="flex gap-2">
          <div className="relative">
            <button
              type="button"
              className="btn-ghost"
              aria-expanded={exportOpen}
              onClick={() =>
                setExportOpen((open) => !open)
              }
            >
              <Download size={16} />
              Export <ChevronDown size={14} />
            </button>
            {exportOpen && (
              <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-white/10 bg-[#080f25] p-1.5 shadow-2xl">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/[0.07]"
                  onClick={() =>
                    runExport(exportCsv)
                  }
                >
                  <FileText size={15} />
                  CSV file
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/[0.07]"
                  onClick={() =>
                    runExport(exportExcel)
                  }
                >
                  <FileSpreadsheet size={15} />
                  Excel sheet (.xls)
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/[0.07]"
                  onClick={() =>
                    runExport(exportWord)
                  }
                >
                  <FileText size={15} />
                  Word document (.docx)
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/[0.07]"
                  onClick={() =>
                    runExport(exportPdf)
                  }
                >
                  <FileText size={15} />
                  PDF (.pdf)
                </button>
              </div>
            )}
          </div>
          {isAdmin && (
            <button
              className="btn"
              onClick={() => setEdit({})}
            >
              <Plus size={16} />
              Add student
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="flex min-w-48 flex-1 overflow-hidden rounded-lg border border-white/10 bg-white/5 transition focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-400/50">
          <input
            ref={studentSearchRef}
            className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-400 focus:ring-0"
            placeholder="Search by Name, Roll No, CNIC, Cell, Faculty, Department, Project or Group"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <button
            type="button"
            aria-label="Focus student search"
            title="Click to search"
            onClick={() =>
              studentSearchRef.current?.focus()
            }
            className="flex h-10 shrink-0 items-center gap-1.5 border-l border-cyan-300 bg-cyan-400 px-3 text-xs font-semibold text-slate-950 shadow-[0_0_16px_rgba(34,211,238,.28)] transition hover:bg-cyan-300"
          >
            <Search size={14} />
            Find
          </button>
        </div>
        <select
          className="inp w-auto"
          aria-label="Filter by class"
          value={cls}
          onChange={(e) => {
            setCls(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="inp w-auto"
          aria-label="Sort by"
          value={sort}
          onChange={(e) =>
            setSort(e.target.value)
          }
        >
          <option value="full_name">
            Sort: name
          </option>
          <option value="roll_number">
            Sort: roll number
          </option>
          <option value="registered_on">
            Sort: registration date
          </option>
        </select>
      </div>
      {error && (
        <p
          className="text-rose-400"
          role="alert"
        >
          {error}
        </p>
      )}
      {exportError && (
        <p
          className="text-rose-400"
          role="alert"
        >
          {exportError}
        </p>
      )}
      {institution.error && (
        <p
          className="text-sm text-amber-300"
          role="status"
        >
          Institution settings could not be
          loaded: {institution.error}
        </p>
      )}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-[2100px] w-full border-collapse text-center text-sm">
            <thead className="sticky top-0 bg-slate-950/95 text-slate-300">
              <tr>
                {[
                  "No.",
                  "Roll number",
                  "Student name",
                  "CNIC",
                  "Cell number",
                  "University",
                  "Campus",
                  "Faculty",
                  "Department",
                  "Class",
                  "Section",
                  "Semester",
                  "Supervisor",
                  "Project",
                  "Project category",
                  "Status",
                  ...(isAdmin
                    ? ["Actions"]
                    : []),
                ].map((h) => (
                  <th
                    key={h}
                    className="border-b border-r border-white/15 px-4 py-3 font-semibold last:border-r-0"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.map((s, i) => {
                const project = s.project;
                const isGroup =
                  project?.project_type ===
                  "group";
                const isGroupLead =
                  isGroup &&
                  s.rowType === "lead";
                const showSharedCells =
                  s.rowType !== "member";
                const sharedCellProps =
                  isGroupLead
                    ? {
                        rowSpan:
                          1 +
                          (project.team_members
                            ?.length || 0),
                        className:
                          "align-middle border-b border-r border-white/10 px-4 py-3",
                      }
                    : {
                        className:
                          "border-b border-r border-white/10 px-4 py-3",
                      };
                return (
                  <tr
                    key={s.rowKey}
                    className={`${s.rowType === "member" ? "bg-violet-400/[0.045]" : "odd:bg-white/[0.025]"} hover:bg-cyan-400/[0.06]`}
                  >
                    <td className="border-b border-r border-white/10 px-4 py-3 text-slate-500">
                      {firstRowNumber + i + 1}
                    </td>
                    <td className="border-b border-r border-white/10 px-4 py-3 font-mono">
                      {s.roll_number || "—"}
                    </td>
                    <td className="border-b border-r border-white/10 px-4 py-3 font-medium">
                      <div>
                        {s.full_name || "—"}
                      </div>
                      {isGroup && (
                        <span
                          className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] ${s.rowType === "member" ? "border-cyan-300/25 bg-cyan-300/10 text-cyan-200" : "border-violet-300/30 bg-violet-300/10 text-violet-200"}`}
                        >{`Member No# ${String(s.rowType === "member" ? s.memberNumber : 1).padStart(2, "0")}${s.rowType === "lead" ? " · Group Leader" : " · Group Member"}`}</span>
                      )}
                    </td>
                    <td className="border-b border-r border-white/10 px-4 py-3 font-mono text-xs">
                      {s.cnic || "—"}
                    </td>
                    <td className="border-b border-r border-white/10 px-4 py-3 font-mono text-xs">
                      {s.cell_number || "—"}
                    </td>
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {
                          institution.universityName
                        }
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {institution.campusName}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {s.faculty || "—"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {s.department || "—"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {s.classes?.name || "—"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {s.section || "—"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {s.semester || "—"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {s.supervisors?.name ||
                          "Unassigned"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        <div className="font-medium">
                          {project?.title ||
                            "—"}
                        </div>
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        {PROJECT_CATEGORY_LABELS[
                          project
                            ?.project_category
                        ] || "—"}
                      </td>
                    )}
                    {showSharedCells && (
                      <td {...sharedCellProps}>
                        <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs capitalize">
                          {project?.status?.replaceAll(
                            "_",
                            " ",
                          ) || "—"}
                        </span>
                      </td>
                    )}
                    {isAdmin &&
                      showSharedCells && (
                        <td
                          {...(isGroupLead
                            ? {
                                rowSpan:
                                  1 +
                                  (project
                                    .team_members
                                    ?.length ||
                                    0),
                                className:
                                  "align-middle border-b border-white/10 px-4 py-3",
                              }
                            : {
                                className:
                                  "border-b border-white/10 px-4 py-3",
                              })}
                        >
                          <div className="flex gap-3">
                            <button
                              aria-label={`Edit ${s.full_name}`}
                              onClick={() =>
                                setEdit(
                                  s.parent,
                                )
                              }
                            >
                              <Pencil
                                size={16}
                              />
                            </button>
                            <button
                              aria-label={`Delete ${s.full_name}`}
                              className="text-rose-400"
                              onClick={() =>
                                del(s.parent)
                              }
                            >
                              <Trash2
                                size={16}
                              />
                            </button>
                          </div>
                        </td>
                      )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {loading && (
          <p className="p-4 text-slate-400">
            Loading students…
          </p>
        )}
        {!loading && !view.length && (
          <p className="p-6 text-slate-400">
            No students match. Add one or clear
            your filters.
          </p>
        )}
      </div>
      <div className="flex justify-between items-center text-sm text-slate-400">
        <span>
          {rows.length} roster entries ·{" "}
          {items.length} saved student records
        </span>
        <div className="flex gap-2 items-center">
          <button
            className="btn-ghost"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          {page} / {pages}
          <button
            className="btn-ghost"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
      {isAdmin && edit && (
        <Form
          classes={classes}
          supervisors={supervisors}
          institution={institution}
          reload={reload}
          student={
            Object.keys(edit).length
              ? edit
              : null
          }
          onClose={() => setEdit(null)}
        />
      )}
    </div>
  );
}
