import axios from "axios";
import {
  getUser,
  errorText,
} from "../lib/auth";
// Ye file dashboard ke summary cards, charts aur technology statistics ko prepare karti hai.
import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Code2,
  FolderKanban,
  GraduationCap,
  Users,
  Trophy,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STATUS_COLORS = {
  completed: "#10d9b0",
  in_progress: "#168bff",
  pending: "#ff9b36",
};
const OTHER_COLORS = [
  "#8b5cf6",
  "#fb7185",
  "#2dd4bf",
  "#a3e635",
  "#f472b6",
  "#818cf8",
  "#f97316",
  "#06b6d4",
];
const CLASS_COLORS = [
  "#0ea5e9",
  "#8b5cf6",
  "#10d9b0",
  "#fb923c",
  "#ec4899",
  "#a3e635",
  "#f43f5e",
  "#6366f1",
];
const DATE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "7days", label: "Last 7 Days" },
  { value: "30days", label: "Last 30 Days" },
  { value: "90days", label: "Last 90 Days" },
  { value: "year", label: "This Year" },
];

const normalizeStatus = (status) =>
  String(status || "unknown")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
const labelStatus = (status) =>
  status.replaceAll("_", " ");
const resultPercent = (project) => {
  const score = Number(project.score);
  const totalMarks = Number(
    project.total_marks,
  );
  if (
    project.score === null ||
    project.score === undefined ||
    project.total_marks === null ||
    project.total_marks === undefined ||
    !Number.isFinite(score) ||
    !Number.isFinite(totalMarks) ||
    totalMarks <= 0
  )
    return null;
  return Math.min(
    100,
    Math.max(0, (score / totalMarks) * 100),
  );
};
const toDate = (value) =>
  value ? new Date(value) : null;
const inRange = (value, range) => {
  const date = toDate(value);
  return Boolean(
    date &&
      !Number.isNaN(date.getTime()) &&
      date >= range.start &&
      date <= range.end,
  );
};

function getDateBounds(option) {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  if (option === "7days")
    start.setDate(start.getDate() - 6);
  else if (option === "30days")
    start.setDate(start.getDate() - 29);
  else if (option === "90days")
    start.setDate(start.getDate() - 89);
  else if (option === "year")
    start.setMonth(0, 1);
  const days = Math.max(
    1,
    Math.ceil(
      (end.getTime() - start.getTime() + 1) /
        86400000,
    ),
  );
  const previousEnd = new Date(
    start.getTime() - 1,
  );
  const previousStart = new Date(
    previousEnd.getTime() - days * 86400000 + 1,
  );
  return {
    start,
    end,
    previousStart,
    previousEnd,
  };
}

function percentChange(current, previous) {
  if (!previous) return current ? null : 0;
  return Math.round(
    ((current - previous) / previous) * 100,
  );
}

function Sparkline({ data, color }) {
  if (!data?.some((point) => point.value > 0))
    return null;
  const gradientId = `spark-${color.replace("#", "")}`;
  return (
    <div className="h-10 w-24 opacity-90">
      <ResponsiveContainer
        width="100%"
        height="100%"
      >
        <AreaChart data={data}>
          <defs>
            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={color}
                stopOpacity={0.45}
              />
              <stop
                offset="100%"
                stopColor={color}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            isAnimationActive
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function MetricCard({
  title,
  value,
  detail,
  change,
  color,
  icon: Icon,
  spark,
  index,
  goodWhenUp = true,
}) {
  const positive =
    change !== null && change >= 0;
  const good =
    change === null
      ? true
      : positive === goodWhenUp;
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      whileHover={{ y: -4 }}
      className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-[#101a3c]/95 via-[#0b1530]/95 to-[#10132f]/95 p-4 shadow-[0_12px_35px_rgba(0,0,0,.25)]"
      style={{ borderColor: `${color}66` }}
    >
      <div
        className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: color }}
      />
      <div className="relative flex items-start justify-between gap-2">
        <div
          className="grid h-11 w-11 place-items-center rounded-xl shadow-[0_0_24px_rgba(0,0,0,.22)]"
          style={{
            color,
            backgroundColor: `${color}22`,
          }}
        >
          <Icon size={22} />
        </div>
        <Sparkline data={spark} color={color} />
      </div>
      <p className="mt-4 text-xs font-medium text-slate-400">
        {title}
      </p>
      <div className="mt-0.5 flex flex-wrap items-end justify-between gap-2">
        <strong className="text-3xl tracking-tight text-slate-100">
          {value}
        </strong>
        {change !== undefined && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold ${good ? "text-emerald-300" : "text-rose-300"}`}
          >
            {change === null ? (
              <TrendingUp size={13} />
            ) : positive ? (
              <ArrowUpRight size={14} />
            ) : (
              <ArrowDownRight size={14} />
            )}
            {change === null
              ? "New"
              : `${Math.abs(change)}%`}
          </span>
        )}
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        {detail}
      </p>
    </motion.article>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  subtitle,
  iconColor = "text-cyan-300",
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className={`mt-0.5 ${iconColor}`}>
        <Icon size={19} />
      </span>
      <div>
        <h2 className="font-semibold text-slate-100">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

function technologiesFor(project) {
  const value = project.technologies;
  if (Array.isArray(value))
    return value
      .map((technology) =>
        typeof technology === "string"
          ? technology
          : technology?.name,
      )
      .filter(Boolean);
  if (typeof value === "string")
    return value
      .split(/[,;\n]/)
      .map((technology) => technology.trim())
      .filter(Boolean);
  return [];
}

function memberLabel(member) {
  if (typeof member === "string") return member;
  return [
    member.full_name,
    member.roll_number,
    member.section
      ? `Section ${member.section}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const projectMetadataAvailable = true;
  const user = getUser();
  const profile = user;
  const isAdmin = user?.role === "admin";
  const [dateOption, setDateOption] =
    useState("30days");
  const [performanceMode, setPerformanceMode] =
    useState("projects");
  const [selectedStatus, setSelectedStatus] =
    useState(null);
  const bounds = useMemo(
    () => getDateBounds(dateOption),
    [dateOption],
  );

  useEffect(() => {
    axios
      .get("/students")
      .then((res) => setItems(res.data))
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, []);

  const allProjects = useMemo(
    () =>
      items.flatMap((student) =>
        (student.projects || []).map(
          (project) => ({
            ...project,
            student,
            registeredAt:
              project.created_at ||
              student.created_at,
            groupMemberCount:
              project.project_type === "group"
                ? 1 +
                  (project.team_members
                    ?.length || 0)
                : 1,
          }),
        ),
      ),
    [items],
  );
  const currentStudents = useMemo(
    () =>
      items.filter((student) =>
        inRange(student.created_at, bounds),
      ),
    [items, bounds],
  );
  const previousStudents = useMemo(
    () =>
      items.filter((student) =>
        inRange(student.created_at, {
          start: bounds.previousStart,
          end: bounds.previousEnd,
        }),
      ),
    [items, bounds],
  );
  const currentProjects = useMemo(
    () =>
      allProjects.filter((project) =>
        inRange(project.registeredAt, bounds),
      ),
    [allProjects, bounds],
  );
  const previousProjects = useMemo(
    () =>
      allProjects.filter((project) =>
        inRange(project.registeredAt, {
          start: bounds.previousStart,
          end: bounds.previousEnd,
        }),
      ),
    [allProjects, bounds],
  );

  const statusData = useMemo(() => {
    const grouped = currentProjects.reduce(
      (result, project) => {
        const key = normalizeStatus(
          project.status,
        );
        if (!result[key])
          result[key] = {
            key,
            count: 0,
            people: 0,
            progressTotal: 0,
            progressCount: 0,
          };
        result[key].count += 1;
        result[key].people +=
          project.groupMemberCount;
        const percentage =
          resultPercent(project);
        if (percentage !== null) {
          result[key].progressTotal +=
            percentage;
          result[key].progressCount += 1;
        }
        return result;
      },
      {
        completed: {
          key: "completed",
          count: 0,
          people: 0,
          progressTotal: 0,
          progressCount: 0,
        },
        in_progress: {
          key: "in_progress",
          count: 0,
          people: 0,
          progressTotal: 0,
          progressCount: 0,
        },
        pending: {
          key: "pending",
          count: 0,
          people: 0,
          progressTotal: 0,
          progressCount: 0,
        },
      },
    );
    return Object.values(grouped)
      .map((entry, index) => ({
        ...entry,
        label: labelStatus(entry.key),
        percentage: currentProjects.length
          ? Math.round(
              (entry.count /
                currentProjects.length) *
                100,
            )
          : 0,
        averageProgress: entry.progressCount
          ? Math.round(
              entry.progressTotal /
                entry.progressCount,
            )
          : null,
        color:
          STATUS_COLORS[entry.key] ||
          OTHER_COLORS[
            index % OTHER_COLORS.length
          ],
      }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          a.label.localeCompare(b.label),
      );
  }, [currentProjects]);

  const completed = currentProjects.filter(
    (project) =>
      normalizeStatus(project.status) ===
      "completed",
  ).length;
  const previousCompleted =
    previousProjects.filter(
      (project) =>
        normalizeStatus(project.status) ===
        "completed",
    ).length;
  const pending = currentProjects.filter(
    (project) =>
      normalizeStatus(project.status) ===
      "pending",
  ).length;
  const previousPending =
    previousProjects.filter(
      (project) =>
        normalizeStatus(project.status) ===
        "pending",
    ).length;
  const completionRate = currentProjects.length
    ? Math.round(
        (completed / currentProjects.length) *
          100,
      )
    : 0;
  const gradedProjects = currentProjects
    .map(resultPercent)
    .filter(
      (percentage) => percentage !== null,
    );
  const averageProgress = gradedProjects.length
    ? Math.round(
        gradedProjects.reduce(
          (sum, percentage) => sum + percentage,
          0,
        ) / gradedProjects.length,
      )
    : null;
  const selectedProjects = selectedStatus
    ? currentProjects.filter(
        (project) =>
          normalizeStatus(project.status) ===
          selectedStatus,
      )
    : [];

  const monthlyData = useMemo(() => {
    const today = new Date();
    return Array.from(
      { length: 12 },
      (_, index) => {
        const monthDate = new Date(
          today.getFullYear(),
          today.getMonth() - 11 + index,
          1,
        );
        const year = monthDate.getFullYear();
        const month = monthDate.getMonth();
        const monthKey = `${year}-${month}`;
        const studentsInMonth = items.filter(
          (student) => {
            const date = student.created_at
              ? new Date(student.created_at)
              : null;
            return (
              date &&
              date.getFullYear() === year &&
              date.getMonth() === month
            );
          },
        ).length;
        const projectsInMonth =
          allProjects.filter((project) => {
            const date = project.registeredAt
              ? new Date(project.registeredAt)
              : null;
            return (
              date &&
              date.getFullYear() === year &&
              date.getMonth() === month
            );
          }).length;
        return {
          monthKey,
          month: monthDate.toLocaleDateString(
            undefined,
            {
              month: "short",
            },
          ),
          students: studentsInMonth,
          projects: projectsInMonth,
        };
      },
    );
  }, [items, allProjects]);

  const spark = (
    dataKey,
    predicate = () => true,
  ) =>
    monthlyData.slice(-6).map((month) => ({
      value:
        dataKey === "students"
          ? month.students
          : allProjects.filter((project) => {
              const date = project.registeredAt
                ? new Date(project.registeredAt)
                : null;
              return (
                date &&
                `${date.getFullYear()}-${date.getMonth()}` ===
                  month.monthKey &&
                predicate(project)
              );
            }).length,
    }));
  const technologyData = useMemo(() => {
    const counts = new Map();
    currentProjects.forEach((project) =>
      technologiesFor(project).forEach(
        (technology) => {
          const key = technology.trim();
          if (key)
            counts.set(
              key,
              (counts.get(key) || 0) + 1,
            );
        },
      ),
    );
    return Array.from(
      counts,
      ([name, count]) => ({
        name,
        count,
      }),
    )
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [currentProjects]);
  const classData = useMemo(() => {
    const counts = new Map();
    const add = (name) => {
      const key = name?.trim() || "Unassigned";
      counts.set(
        key,
        (counts.get(key) || 0) + 1,
      );
    };
    currentStudents.forEach((student) => {
      add(student.classes?.name);
      const project = student.projects?.[0];
      if (project?.project_type === "group")
        (project.team_members || []).forEach(
          (member) => {
            if (typeof member !== "string")
              add(member.class_name);
          },
        );
    });
    return Array.from(
      counts,
      ([name, count]) => ({
        name,
        count,
      }),
    ).sort((a, b) => b.count - a.count);
  }, [currentStudents]);
  const classTotal = classData.reduce(
    (sum, row) => sum + row.count,
    0,
  );
  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (isAdmin ? "Admin" : "there");
  const studentChange = percentChange(
    currentStudents.length,
    previousStudents.length,
  );
  const projectChange = percentChange(
    currentProjects.length,
    previousProjects.length,
  );
  const completedChange = percentChange(
    completed,
    previousCompleted,
  );
  const pendingChange = percentChange(
    pending,
    previousPending,
  );
  const dateLabel = DATE_OPTIONS.find(
    (option) => option.value === dateOption,
  )?.label;

  const supervisorData = useMemo(() => {
    const groups = new Map();
    const createGroup = (name) => {
      if (!groups.has(name))
        groups.set(name, {
          name,
          students: 0,
          projects: 0,
          completed: 0,
          inProgress: 0,
          pending: 0,
        });
      return groups.get(name);
    };
    currentStudents.forEach((student) => {
      const name =
        student.supervisors?.name ||
        "Unassigned";
      const project = student.projects?.[0];
      createGroup(name).students +=
        project?.project_type === "group"
          ? 1 +
            (project.team_members?.length || 0)
          : 1;
    });
    currentProjects.forEach((project) => {
      const name =
        project.student.supervisors?.name ||
        "Unassigned";
      const group = createGroup(name);
      group.projects += 1;
      const status = normalizeStatus(
        project.status,
      );
      if (status === "completed")
        group.completed += 1;
      else if (status === "in_progress")
        group.inProgress += 1;
      else if (status === "pending")
        group.pending += 1;
    });
    return Array.from(groups.values()).sort(
      (a, b) =>
        b.students - a.students ||
        b.projects - a.projects,
    );
  }, [currentStudents, currentProjects]);

  const recentStudents = [...currentStudents]
    .sort(
      (a, b) =>
        (new Date(
          b.created_at || 0,
        ).getTime() || 0) -
        (new Date(
          a.created_at || 0,
        ).getTime() || 0),
    )
    .slice(0, 5);
  const recentProjects = [...currentProjects]
    .sort(
      (a, b) =>
        (new Date(
          b.registeredAt || 0,
        ).getTime() || 0) -
        (new Date(
          a.registeredAt || 0,
        ).getTime() || 0),
    )
    .slice(0, 5);
  const positions = currentProjects
    .map((project) => ({
      ...project,
      resultPercent: resultPercent(project),
    }))
    .filter(
      (project) =>
        project.resultPercent !== null,
    )
    .sort(
      (a, b) =>
        b.resultPercent - a.resultPercent ||
        a.student.full_name.localeCompare(
          b.student.full_name,
        ),
    );

  return (
    <div id="overview" className="space-y-5">
      <motion.section
        id="dashboard-settings"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-blue-400/20 bg-gradient-to-r from-[#0a1430] via-[#11133b] to-[#160d35] p-5 shadow-[0_15px_45px_rgba(0,0,0,.28)] md:p-6"
      >
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-20 h-48 w-[65%] rounded-full bg-blue-500/25 blur-[55px]"
          animate={{
            x: [0, 26, 0],
            opacity: [0.35, 0.7, 0.35],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
          }}
        />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute right-0 top-7 h-24 w-[55%] opacity-40"
          animate={{ x: [-18, 12, -18] }}
          transition={{
            duration: 12,
            repeat: Infinity,
          }}
        >
          <svg
            viewBox="0 0 640 100"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient
                id="wave"
                x1="0"
                x2="1"
              >
                <stop
                  stopColor="#2563eb"
                  stopOpacity="0"
                />
                <stop
                  offset=".45"
                  stopColor="#0ea5e9"
                />
                <stop
                  offset="1"
                  stopColor="#9333ea"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>
            <path
              d="M0 55 C100 5 150 100 250 45 S400 10 470 48 570 85 640 24"
              fill="none"
              stroke="url(#wave)"
              strokeWidth="3"
            />
            <path
              d="M0 70 C100 20 170 110 275 55 S440 15 500 55 580 88 640 43"
              fill="none"
              stroke="url(#wave)"
              strokeWidth="1.5"
            />
          </svg>
        </motion.div>
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-cyan-200">
              SSMS · Student Supervision
              Management System
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              👋 Welcome Back, {displayName}!
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Here&apos;s what&apos;s happening
              with your SSMS system today.
            </p>
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-blue-300/20 bg-[#08112a]/80 px-3 py-2 text-sm text-slate-300">
            <CalendarDays
              size={16}
              className="text-cyan-300"
            />
            <select
              aria-label="Dashboard date range"
              className="bg-transparent outline-none"
              value={dateOption}
              onChange={(event) =>
                setDateOption(
                  event.target.value,
                )
              }
            >
              {DATE_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  className="bg-slate-900"
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Students"
          value={
            loading
              ? "…"
              : currentStudents.length
          }
          detail={`${dateLabel} · from previous period`}
          change={studentChange}
          color="#8b5cf6"
          icon={Users}
          spark={spark("students")}
          index={0}
        />
        <MetricCard
          title="Total Projects"
          value={
            loading
              ? "…"
              : currentProjects.length
          }
          detail={`${dateLabel} · from previous period`}
          change={projectChange}
          color="#168bff"
          icon={FolderKanban}
          spark={spark("projects")}
          index={1}
        />
        <MetricCard
          title="Completed Projects"
          value={loading ? "…" : completed}
          detail={`${completionRate}% of selected projects`}
          change={completedChange}
          color="#10d9b0"
          icon={CheckCircle2}
          spark={spark(
            "projects",
            (project) =>
              normalizeStatus(
                project.status,
              ) === "completed",
          )}
          index={2}
        />
        <MetricCard
          title="Pending Projects"
          value={loading ? "…" : pending}
          detail="Awaiting completion"
          change={pendingChange}
          color="#ff9b36"
          icon={Clock3}
          spark={spark(
            "projects",
            (project) =>
              normalizeStatus(
                project.status,
              ) === "pending",
          )}
          index={3}
          goodWhenUp={false}
        />
      </div>

      {error && (
        <p
          className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-sm text-rose-300"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,.85fr)]">
        <section
          id="project-status"
          className="glass min-w-0 p-4 md:p-5"
        >
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <SectionHeading
              icon={Activity}
              title="Project Status Overview"
              subtitle={`Current status of all projects · ${currentProjects.length} total`}
            />
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
              {Object.entries(
                STATUS_COLORS,
              ).map(([key, color]) => (
                <span
                  key={key}
                  className="flex items-center gap-1.5 capitalize"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: color,
                    }}
                  />
                  {labelStatus(key)}
                </span>
              ))}
            </div>
          </div>
          {statusData.length ? (
            <ResponsiveContainer
              width="100%"
              height={230}
            >
              <BarChart
                data={statusData}
                layout="vertical"
                margin={{
                  top: 4,
                  right: 32,
                  bottom: 4,
                  left: 3,
                }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="#ffffff18"
                />
                <XAxis
                  type="number"
                  domain={[0, "dataMax"]}
                  tick={{
                    fill: "#94a3b8",
                    fontSize: 10,
                  }}
                  axisLine={{
                    stroke: "#ffffff25",
                  }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={94}
                  tick={{
                    fill: "#cbd5e1",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#ffffff0a" }}
                  contentStyle={{
                    background: "#060b1f",
                    border:
                      "1px solid #ffffff22",
                    borderRadius: 10,
                    color: "#f8fafc",
                  }}
                  formatter={(
                    value,
                    _name,
                    entry,
                  ) => [
                    `${value} projects · ${entry.payload.percentage}% · ${entry.payload.people} students`,
                    "Status",
                  ]}
                />
                <Bar
                  dataKey="count"
                  name="Projects"
                  barSize={22}
                  radius={[0, 7, 7, 0]}
                  cursor="pointer"
                  onClick={(entry) =>
                    setSelectedStatus(entry.key)
                  }
                >
                  {statusData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      stroke={
                        entry.key ===
                        selectedStatus
                          ? "#ffffff"
                          : "none"
                      }
                      strokeWidth={2}
                    />
                  ))}
                  <LabelList
                    dataKey="percentage"
                    position="right"
                    formatter={(value) =>
                      `${value}%`
                    }
                    fill="#e2e8f0"
                    fontSize={11}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="grid h-[230px] place-items-center text-sm text-slate-400">
              {loading
                ? "Loading project status…"
                : "No project records in this date range."}
            </p>
          )}
          {statusData.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {statusData.map((status) => (
                <button
                  key={status.key}
                  type="button"
                  onClick={() =>
                    setSelectedStatus(
                      status.key,
                    )
                  }
                  aria-pressed={
                    selectedStatus ===
                    status.key
                  }
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition ${selectedStatus === status.key ? "bg-white/10" : "bg-white/[0.025] hover:bg-white/[0.07]"}`}
                  style={{
                    borderColor: `${status.color}66`,
                  }}
                >
                  <span
                    className="capitalize"
                    style={{
                      color: status.color,
                    }}
                  >
                    {status.label}
                  </span>
                  <span className="ml-2 text-slate-300">
                    {status.count} ·{" "}
                    {status.percentage}%
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span
                className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300"
                style={{
                  width: `${completionRate}%`,
                }}
              />
            </span>
            <span>
              {completionRate}% complete by
              status
            </span>
            <span>
              · Avg. result{" "}
              {averageProgress === null
                ? "—"
                : `${averageProgress}%`}
            </span>
          </div>
          {selectedStatus &&
            selectedProjects.length > 0 && (
              <div className="mt-4 border-t border-white/10 pt-3">
                <h3 className="mb-2 text-sm font-medium capitalize text-slate-200">
                  {labelStatus(selectedStatus)}{" "}
                  projects
                </h3>
                <div className="grid gap-2 md:grid-cols-2">
                  {selectedProjects.map(
                    (project) => {
                      const percentage =
                        resultPercent(project);
                      return (
                        <article
                          key={project.id}
                          className="rounded-lg border border-white/10 bg-white/[0.025] p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium">
                                {project.title ||
                                  "Untitled project"}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {
                                  project
                                    .student
                                    .full_name
                                }{" "}
                                ·{" "}
                                {
                                  project
                                    .student
                                    .roll_number
                                }
                                {project.project_type ===
                                "group"
                                  ? ` · Group of ${project.groupMemberCount}`
                                  : ""}
                              </p>
                            </div>
                            <span className="text-xs text-cyan-200">
                              {percentage ===
                              null
                                ? "Not graded"
                                : `${Math.round(percentage)}% result`}
                            </span>
                          </div>
                          {project.project_type ===
                            "group" && (
                            <p className="mt-2 text-xs text-slate-400">
                              {(
                                project.team_members ||
                                []
                              )
                                .map(
                                  memberLabel,
                                )
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          )}
                          {percentage !==
                            null && (
                            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-cyan-300"
                                style={{
                                  width: `${percentage}%`,
                                }}
                              />
                            </div>
                          )}
                        </article>
                      );
                    },
                  )}
                </div>
              </div>
            )}
          <div className="mt-3 rounded-xl border border-violet-400/25 bg-gradient-to-br from-blue-950/70 to-violet-950/70 p-3 text-center">
            <Trophy
              size={22}
              className="mx-auto text-amber-300"
            />
            <strong className="mt-1 block text-2xl text-white">
              {completionRate}%
            </strong>
            <span className="text-xs text-slate-300">
              Completion Rate
            </span>
            <span className="mt-1 block text-[10px] text-emerald-300">
              {completed} of{" "}
              {currentProjects.length} projects
              completed
            </span>
          </div>
        </section>

        <section
          id="class-breakdown"
          className="glass min-w-0 p-4 md:p-5"
        >
          <SectionHeading
            icon={Users}
            title="Students by Class"
            subtitle="Distribution of students across classes"
            iconColor="text-sky-300"
          />
          {classData.length ? (
            <div className="grid items-center gap-3 sm:grid-cols-[minmax(145px,.9fr)_minmax(140px,1fr)]">
              <div className="relative h-52 min-w-0">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={classData}
                      dataKey="count"
                      nameKey="name"
                      innerRadius="58%"
                      outerRadius="84%"
                      paddingAngle={3}
                      stroke="none"
                    >
                      {classData.map(
                        (row, index) => (
                          <Cell
                            key={row.name}
                            fill={
                              CLASS_COLORS[
                                index %
                                  CLASS_COLORS.length
                              ]
                            }
                          />
                        ),
                      )}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "#060b1f",
                        border:
                          "1px solid #ffffff22",
                        borderRadius: 10,
                      }}
                      formatter={(
                        value,
                        name,
                      ) => [
                        `${value} students`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                  <strong className="text-2xl">
                    {classTotal}
                  </strong>
                  <span className="text-[10px] text-slate-400">
                    Total
                  </span>
                </div>
              </div>
              <ul className="max-h-52 space-y-3 overflow-y-auto pr-1">
                {classData.map((row, index) => (
                  <li
                    key={row.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-slate-300">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            CLASS_COLORS[
                              index %
                                CLASS_COLORS.length
                            ],
                        }}
                      />
                      <span className="truncate">
                        {row.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-slate-400">
                      {row.count} (
                      {classTotal
                        ? Math.round(
                            (row.count /
                              classTotal) *
                              100,
                          )
                        : 0}
                      %)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="grid h-52 place-items-center text-center text-sm text-slate-400">
              {loading
                ? "Loading class data…"
                : "No student records in this date range."}
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section
          id="technology-usage"
          className="glass min-w-0 p-4 md:p-5"
        >
          <SectionHeading
            icon={Code2}
            title="Technology Usage"
            subtitle="Most used technologies in projects"
            iconColor="text-blue-300"
          />
          {technologyData.length ? (
            <ResponsiveContainer
              width="100%"
              height={235}
            >
              <BarChart
                data={technologyData}
                margin={{
                  top: 16,
                  right: 8,
                  bottom: 4,
                  left: -18,
                }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#ffffff15"
                />
                <XAxis
                  dataKey="name"
                  tick={{
                    fill: "#cbd5e1",
                    fontSize: 10,
                  }}
                  interval={0}
                  axisLine={{
                    stroke: "#ffffff20",
                  }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fill: "#94a3b8",
                    fontSize: 10,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "#060b1f",
                    border:
                      "1px solid #ffffff22",
                    borderRadius: 10,
                  }}
                  formatter={(value) => [
                    `${value} projects`,
                    "Usage",
                  ]}
                />
                <Bar
                  dataKey="count"
                  radius={[7, 7, 0, 0]}
                >
                  {technologyData.map(
                    (entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={
                          CLASS_COLORS[
                            (index + 1) %
                              CLASS_COLORS.length
                          ]
                        }
                      />
                    ),
                  )}
                  <LabelList
                    dataKey="count"
                    position="top"
                    fill="#e2e8f0"
                    fontSize={11}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="grid h-[235px] place-items-center rounded-xl border border-dashed border-white/10 px-6 text-center text-sm text-slate-400">
              {projectMetadataAvailable ===
              false
                ? "Run the full dashboard metadata SQL migration to enable technology analytics and position results, then refresh."
                : loading
                  ? "Loading technology data…"
                  : "No technologies are recorded yet. Add comma-separated technologies when creating or editing a project."}
            </div>
          )}
        </section>

        <section
          id="monthly-performance"
          className="glass min-w-0 p-4 md:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeading
              icon={TrendingUp}
              title="Monthly Performance"
              subtitle="Actual student and project records · last 12 months"
              iconColor="text-cyan-300"
            />
            <div className="flex rounded-lg border border-white/10 bg-slate-950/40 p-0.5">
              {["projects", "students"].map(
                (mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      setPerformanceMode(mode)
                    }
                    className={`rounded-md px-3 py-1.5 text-xs capitalize transition ${performanceMode === mode ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white" : "text-slate-400 hover:text-white"}`}
                  >
                    {mode}
                  </button>
                ),
              )}
            </div>
          </div>
          <ResponsiveContainer
            width="100%"
            height={235}
          >
            <AreaChart
              data={monthlyData}
              margin={{
                top: 12,
                right: 12,
                bottom: 0,
                left: -18,
              }}
            >
              <defs>
                <linearGradient
                  id="monthlyGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={
                      performanceMode ===
                      "projects"
                        ? "#22d3ee"
                        : "#a78bfa"
                    }
                    stopOpacity={0.4}
                  />
                  <stop
                    offset="100%"
                    stopColor={
                      performanceMode ===
                      "projects"
                        ? "#22d3ee"
                        : "#a78bfa"
                    }
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#ffffff15" />
              <XAxis
                dataKey="month"
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#060b1f",
                  border: "1px solid #ffffff22",
                  borderRadius: 10,
                }}
                formatter={(value) => [
                  `${value} ${performanceMode}`,
                  performanceMode,
                ]}
              />
              <Area
                type="monotone"
                dataKey={performanceMode}
                stroke={
                  performanceMode === "projects"
                    ? "#22d3ee"
                    : "#a78bfa"
                }
                strokeWidth={3}
                fill="url(#monthlyGradient)"
                activeDot={{
                  r: 5,
                  strokeWidth: 0,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section
          id="positions"
          className="glass min-w-0 p-4 md:p-5 xl:col-span-2"
        >
          <SectionHeading
            icon={Trophy}
            title="Student & Group Positions"
            subtitle="Ranked by score as a percentage of total marks. Projects without marks are not ranked."
            iconColor="text-amber-300"
          />
          {positions.length ? (
            <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {positions.map((entry, index) => {
                const members = (
                  entry.team_members || []
                )
                  .map(memberLabel)
                  .filter(Boolean);
                const displayName =
                  entry.project_type === "group"
                    ? entry.group_name ||
                      `Group · ${entry.groupMemberCount} members`
                    : entry.student.full_name;
                return (
                  <li
                    key={entry.id}
                    className="relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-slate-950/60 to-blue-950/25 p-4"
                  >
                    <div className="absolute right-3 top-3 text-2xl font-black text-white/10">
                      #{index + 1}
                    </div>
                    <div className="flex items-start gap-3">
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold ${index === 0 ? "bg-amber-300/15 text-amber-200" : "bg-white/[0.06] text-slate-300"}`}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate pr-7 font-semibold text-slate-100">
                          {displayName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {entry.title ||
                            "Untitled project"}{" "}
                          ·{" "}
                          {entry.project_type ===
                          "group"
                            ? "Group"
                            : `Roll ${entry.student.roll_number}`}
                        </p>
                      </div>
                    </div>
                    {entry.project_type ===
                      "group" && (
                      <p className="mt-2 text-xs text-slate-400">
                        Lead:{" "}
                        {
                          entry.student
                            .full_name
                        }{" "}
                        ·{" "}
                        {
                          entry.student
                            .roll_number
                        }
                      </p>
                    )}
                    {members.length > 0 && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {members.join(", ")}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-cyan-200">
                        {Math.round(
                          entry.resultPercent,
                        )}
                        %{" "}
                        <span className="font-normal text-slate-400">
                          marks
                        </span>
                      </span>
                      <span className="text-xs text-slate-300">
                        {entry.grade
                          ? `Grade ${entry.grade}`
                          : "No grade"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Marks: {entry.score} /{" "}
                      {entry.total_marks}
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                        style={{
                          width: `${entry.resultPercent}%`,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="py-6 text-center text-sm text-slate-400">
              {currentProjects.length
                ? "Enter score and total marks to calculate positions."
                : "Positions will appear when projects are added."}
            </p>
          )}
        </section>

        <section className="glass min-w-0 p-4 md:p-5">
          <SectionHeading
            icon={GraduationCap}
            title="Recent Students"
            subtitle="Latest registrations in the selected period"
          />
          <div className="space-y-1">
            {recentStudents.map((student) => (
              <div
                key={student.id}
                className="flex items-center gap-3 border-b border-white/[0.06] py-2.5 last:border-0"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500/70 to-violet-600/70 text-xs font-bold">
                  {student.full_name
                    ?.split(/\s+/)
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {student.full_name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {student.roll_number} ·{" "}
                    {student.classes?.name ||
                      "No class"}
                    {student.section
                      ? ` / ${student.section}`
                      : ""}
                  </p>
                </div>
                <div className="hidden max-w-[42%] text-right sm:block">
                  <p className="truncate text-xs text-slate-300">
                    {student.projects?.[0]
                      ?.title || "No project"}
                  </p>
                  <p className="truncate text-[10px] text-slate-500">
                    {student.supervisors
                      ?.name ||
                      "Unassigned"}{" "}
                    ·{" "}
                    {formatDate(
                      student.created_at,
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {!recentStudents.length && (
            <p className="py-6 text-center text-sm text-slate-400">
              No students registered in this
              date range.
            </p>
          )}
        </section>

        <section
          id="recent-projects"
          className="glass min-w-0 p-4 md:p-5"
        >
          <SectionHeading
            icon={FolderKanban}
            title="Recent Projects"
            subtitle="Status, technology, marks result and deadline"
          />
          <div className="space-y-1">
            {recentProjects.map((project) => {
              const status = normalizeStatus(
                project.status,
              );
              const technologies =
                technologiesFor(project).slice(
                  0,
                  3,
                );
              const percentage =
                resultPercent(project);
              return (
                <div
                  key={project.id}
                  className="border-b border-white/[0.06] py-2.5 last:border-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {project.title ||
                          "Untitled project"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {
                          project.student
                            .full_name
                        }{" "}
                        ·{" "}
                        {
                          project.student
                            .roll_number
                        }
                        {project.project_type ===
                        "group"
                          ? ` · Group (${project.groupMemberCount})`
                          : ""}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-1 text-[10px] capitalize"
                      style={{
                        color:
                          STATUS_COLORS[
                            status
                          ] || "#c4b5fd",
                        backgroundColor: `${STATUS_COLORS[status] || "#8b5cf6"}20`,
                      }}
                    >
                      {labelStatus(status)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {technologies.map(
                        (technology) => (
                          <span
                            key={technology}
                            className="rounded bg-blue-400/10 px-1.5 py-0.5 text-[10px] text-blue-200"
                          >
                            {technology}
                          </span>
                        ),
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Due{" "}
                      {formatDate(
                        project.deadline,
                      )}
                    </span>
                  </div>
                  {percentage === null ? (
                    <p className="mt-2 text-[10px] text-slate-500">
                      No marks entered
                    </p>
                  ) : (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                      <span className="w-9 text-right text-[10px] text-slate-400">
                        {Math.round(percentage)}
                        %
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {!recentProjects.length && (
            <p className="py-6 text-center text-sm text-slate-400">
              No projects in this date range.
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section
          id="supervisor-performance"
          className="glass min-w-0 p-4 md:p-5"
        >
          <SectionHeading
            icon={Trophy}
            title="Supervisor Performance"
            subtitle="Students and assigned project statuses in the selected date range"
            iconColor="text-amber-300"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="text-slate-500">
                <tr>
                  <th className="pb-2 font-medium">
                    Supervisor
                  </th>
                  <th className="pb-2 font-medium">
                    Students
                  </th>
                  <th className="pb-2 font-medium">
                    Assigned projects
                  </th>
                  <th className="pb-2 font-medium">
                    Completed
                  </th>
                  <th className="pb-2 font-medium">
                    In progress
                  </th>
                  <th className="pb-2 font-medium">
                    Pending
                  </th>
                </tr>
              </thead>
              <tbody>
                {supervisorData.map((row) => (
                  <tr
                    key={row.name}
                    className="border-t border-white/[0.06]"
                  >
                    <td className="py-2.5 font-medium text-slate-200">
                      {row.name}
                    </td>
                    <td className="py-2.5 text-slate-300">
                      {row.students}
                    </td>
                    <td className="py-2.5 text-violet-300">
                      {row.projects}
                    </td>
                    <td className="py-2.5 text-emerald-300">
                      {row.completed}
                    </td>
                    <td className="py-2.5 text-sky-300">
                      {row.inProgress}
                    </td>
                    <td className="py-2.5 text-amber-300">
                      {row.pending}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!supervisorData.length && (
            <p className="py-6 text-center text-sm text-slate-400">
              No supervisor assignments in this
              date range.
            </p>
          )}
        </section>

        <section
          id="recent-activities"
          className="glass min-w-0 p-4 md:p-5"
        >
          <SectionHeading
            icon={Activity}
            title="Recent Activities"
            subtitle="Latest database-recorded student registrations"
          />
          {recentStudents.length ? (
            <ul className="space-y-3">
              {recentStudents.map((student) => (
                <li
                  key={student.id}
                  className="flex items-start gap-3"
                >
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,.5)]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-200">
                      Student registered
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {student.full_name} ·{" "}
                      {student.roll_number}
                    </p>
                  </div>
                  <time className="shrink-0 text-[10px] text-slate-500">
                    {formatDate(
                      student.created_at,
                    )}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-slate-400">
              No registration activity in this
              date range.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
