import axios from "axios";
import {
  getUser,
  removeUser,
} from "../lib/auth";
// Ye file common header, navigation aur layout ko ek simple component mein rakhti hai.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  Bell,
  BookOpen,
  Boxes,
  ChartNoAxesColumn,
  ChevronDown,
  Clock3,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from "lucide-react";

const navigation = [
  {
    label: "Dashboard",
    to: "/",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Admin Panel",
    to: "/admin",
    icon: ShieldCheck,
    adminOnly: true,
  },
  {
    label: "Students",
    to: "/students",
    icon: Users,
  },
  {
    label: "Supervisors",
    to: "/#supervisor-performance",
    icon: GraduationCap,
  },
  {
    label: "Projects",
    to: "/#recent-projects",
    icon: FolderKanban,
  },
  {
    label: "Classes",
    to: "/#class-breakdown",
    icon: BookOpen,
  },
  {
    label: "Technologies",
    to: "/#technology-usage",
    icon: Boxes,
  },
  {
    label: "Notifications",
    to: "/#recent-activities",
    icon: Bell,
  },
  {
    label: "Reports",
    to: "/#monthly-performance",
    icon: ChartNoAxesColumn,
  },
  {
    label: "Positions",
    to: "/#positions",
    icon: Trophy,
  },
  {
    label: "Settings",
    to: "/#dashboard-settings",
    icon: Settings,
  },
];

function isOverdue(project) {
  return (
    project.deadline &&
    project.deadline <
      new Date().toISOString().slice(0, 10) &&
    String(
      project.status || "",
    ).toLowerCase() !== "completed"
  );
}

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef(null);
  const [user, setUser] = useState(getUser);
  const [items, setItems] = useState([]);
  const profile = user;
  const isAdmin = user?.role === "admin";

  // Students load karta hai; data badalne par dobara load hota hai
  useEffect(() => {
    const load = () => {
      setUser(getUser());
      if (!getUser()) return;
      axios
        .get("/students")
        .then((res) => setItems(res.data))
        .catch((err) => console.log(err));
    };
    load();
    window.addEventListener(
      "data-changed",
      load,
    );
    return () =>
      window.removeEventListener(
        "data-changed",
        load,
      );
  }, [location.pathname]);

  const handleLogout = () => {
    removeUser();
    window.location.reload();
  };
  const [mobileOpen, setMobileOpen] =
    useState(false);
  const [query, setQuery] = useState("");
  const [
    notificationsOpen,
    setNotificationsOpen,
  ] = useState(false);
  const [profileOpen, setProfileOpen] =
    useState(false);

  const projects = useMemo(
    () =>
      items.flatMap((student) =>
        (student.projects || []).map(
          (project) => ({
            ...project,
            student,
          }),
        ),
      ),
    [items],
  );
  const alerts = useMemo(
    () =>
      projects
        .filter(
          ({ status, ...project }) =>
            status === "pending" ||
            isOverdue({ ...project, status }),
        )
        .slice(0, 6),
    [projects],
  );
  const matches = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return [];
    return items
      .filter((student) =>
        `${student.full_name} ${student.roll_number} ${student.cnic} ${student.projects?.map((project) => `${project.title} ${project.group_name || ""} ${project.project_category || ""} ${(project.team_members || []).map((member) => (typeof member === "string" ? member : `${member.full_name || ""} ${member.roll_number || ""} ${member.cnic || ""} ${member.cell_number || ""}`)).join(" ")}`).join(" ")}`
          .toLowerCase()
          .includes(search),
      )
      .slice(0, 5);
  }, [items, query]);
  const profileName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email ||
    "Guest";
  const profileInitial =
    profileName
      .trim()
      .charAt(0)
      .toUpperCase() || "V";

  useEffect(() => {
    const onShortcut = (event) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "f"
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener(
      "keydown",
      onShortcut,
    );
    return () =>
      window.removeEventListener(
        "keydown",
        onShortcut,
      );
  }, []);
  useEffect(() => {
    if (!location.hash) return;
    const timer = window.setTimeout(
      () =>
        document
          .getElementById(
            location.hash.slice(1),
          )
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
      100,
    );
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.hash]);

  const runSearch = (value = query) => {
    const search = value.trim();
    if (!search) return;
    navigate(
      `/students?search=${encodeURIComponent(search)}`,
    );
    setQuery("");
    setMobileOpen(false);
  };
  const selectStudent = (student) => {
    navigate(
      `/students?search=${encodeURIComponent(student.roll_number)}`,
    );
    setQuery("");
  };

  return (
    <div className="min-h-screen text-slate-100">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 md:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-blue-400/20 bg-[#050b20]/95 p-4 shadow-[12px_0_50px_rgba(2,8,30,.5)] backdrop-blur-2xl transition-transform duration-300 md:w-[220px] ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="mb-7 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="flex items-center gap-3"
            onClick={() => setMobileOpen(false)}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 text-cyan-100 shadow-[0_0_28px_rgba(37,99,235,.65)]">
              <GraduationCap size={27} />
            </span>
            <span>
              <span className="block text-lg font-bold tracking-wide">
                SSMS
              </span>
              <span className="block max-w-[130px] text-[10px] leading-3 text-slate-400">
                Student Supervision Management
                System
              </span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            className="text-slate-400 md:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">
          Workspace
        </p>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {navigation
            .filter(
              ({ adminOnly }) =>
                !adminOnly || isAdmin,
            )
            .map(
              ({
                label,
                to,
                icon: Icon,
                exact,
              }) => {
                const activeClass = ({
                  isActive,
                }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 ${isActive ? "bg-gradient-to-r from-violet-600/90 to-blue-700/90 font-semibold text-white shadow-[0_5px_22px_rgba(79,70,229,.35)]" : "text-slate-400 hover:translate-x-0.5 hover:bg-white/[0.06] hover:text-slate-100"}`;
                return to.includes("#") ? (
                  <Link
                    key={label}
                    to={to}
                    onClick={() =>
                      setMobileOpen(false)
                    }
                    className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition-all duration-200 hover:translate-x-0.5 hover:bg-white/[0.06] hover:text-slate-100"
                  >
                    <Icon
                      size={17}
                      className="text-slate-500 transition-colors group-hover:text-cyan-300"
                    />
                    {label}
                  </Link>
                ) : (
                  <NavLink
                    key={label}
                    to={to}
                    end={exact}
                    onClick={() =>
                      setMobileOpen(false)
                    }
                    className={activeClass}
                  >
                    <Icon size={17} />
                    {label}
                  </NavLink>
                );
              },
            )}
        </nav>

        <div className="mt-4 rounded-2xl border border-blue-400/25 bg-gradient-to-br from-blue-950/90 via-indigo-950/80 to-violet-950/70 p-4 text-center shadow-[0_0_28px_rgba(37,99,235,.15)]">
          <div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full bg-cyan-400/10 text-cyan-300 shadow-[0_0_25px_rgba(34,211,238,.35)]">
            <GraduationCap size={34} />
          </div>
          <p className="text-sm font-semibold">
            Build Better
          </p>
          <p className="text-xs text-slate-300">
            Supervise Smarter
          </p>
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-xs font-bold">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              profileInitial
            )}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs text-slate-400">
            {user
              ? `${isAdmin ? "Admin" : "Viewer"} · ${user.email}`
              : "Viewing only"}
          </span>
        </div>
      </aside>

      <div className="min-h-screen md:pl-[220px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center gap-3 border-b border-white/[0.07] bg-[#050b20]/80 px-4 backdrop-blur-xl md:px-7">
          <button
            type="button"
            aria-label="Open navigation"
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div className="relative min-w-0 max-w-[390px] flex-1">
            <form
              className="flex"
              onSubmit={(event) => {
                event.preventDefault();
                runSearch();
              }}
            >
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) =>
                  setQuery(event.target.value)
                }
                onFocus={() =>
                  setProfileOpen(false)
                }
                placeholder="Search"
                className="h-10 min-w-0 flex-1 rounded-l-xl border border-r-0 border-blue-300/15 bg-[#0b1430]/80 pl-9 pr-3 text-sm text-slate-100 outline-none transition focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-400/10"
              />
              <button
                type="button"
                aria-label="Focus search (Ctrl + F)"
                onClick={() =>
                  searchRef.current?.focus()
                }
                className="h-10 shrink-0 rounded-r-xl border border-l-0 border-cyan-300 bg-cyan-400 px-3 text-xs font-semibold text-slate-950 shadow-[0_0_16px_rgba(34,211,238,.28)] transition hover:bg-cyan-300"
              >
                <kbd>Ctrl + F</kbd>
              </button>
            </form>
            {query.trim() && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-white/10 bg-[#080f25] shadow-2xl">
                {matches.length ? (
                  matches.map((student) => (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() =>
                        selectStudent(student)
                      }
                      className="flex w-full items-center justify-between gap-3 border-b border-white/5 px-3 py-2.5 text-left text-sm hover:bg-white/[0.06]"
                    >
                      <span className="truncate">
                        {student.full_name}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-slate-500">
                        {student.roll_number}
                      </span>
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    onClick={() => runSearch()}
                    className="w-full px-3 py-3 text-left text-sm text-slate-400 hover:bg-white/[0.06]"
                  >
                    Search Students for “{query}
                    ”
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={
                  notificationsOpen
                }
                onClick={() => {
                  setNotificationsOpen(
                    !notificationsOpen,
                  );
                  setProfileOpen(false);
                }}
                className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-300 transition hover:bg-white/[0.07] hover:text-white"
              >
                <Bell size={18} />
                {alerts.length > 0 && (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                    {alerts.length}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-12 z-50 w-[min(90vw,340px)] rounded-2xl border border-white/10 bg-[#080f25] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-semibold">
                      Project alerts
                    </h3>
                    <span className="text-xs text-slate-500">
                      {alerts.length} items
                    </span>
                  </div>
                  {alerts.length ? (
                    alerts.map(
                      ({
                        id,
                        title,
                        status,
                        deadline,
                        student,
                      }) => (
                        <div
                          key={`${id}-${student.id}`}
                          className="border-t border-white/5 py-2.5 text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <Clock3
                              size={14}
                              className={
                                isOverdue({
                                  deadline,
                                  status,
                                })
                                  ? "text-rose-400"
                                  : "text-amber-300"
                              }
                            />
                            <span className="font-medium">
                              {title ||
                                "Untitled project"}
                            </span>
                          </div>
                          <p className="pl-5 text-xs text-slate-400">
                            {student.full_name}{" "}
                            ·{" "}
                            {isOverdue({
                              deadline,
                              status,
                            })
                              ? "Overdue"
                              : "Pending"}
                            {deadline
                              ? ` · due ${deadline}`
                              : ""}
                          </p>
                        </div>
                      ),
                    )
                  ) : (
                    <p className="py-4 text-sm text-slate-400">
                      No pending or overdue
                      project alerts.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-white/[0.07]"
              >
                <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-sm font-bold">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    profileInitial
                  )}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold">
                    {user
                      ? isAdmin
                        ? "Admin"
                        : "Viewer"
                      : "Guest"}
                  </span>
                  <span className="block max-w-28 truncate text-[10px] text-slate-500">
                    {user
                      ? profileName
                      : "Read-only access"}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className="hidden text-slate-500 sm:block"
                />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-50 w-48 rounded-xl border border-white/10 bg-[#080f25] p-2 shadow-2xl">
                  {user ? (
                    <>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() =>
                            setProfileOpen(
                              false,
                            )
                          }
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-cyan-200 hover:bg-white/[0.07]"
                        >
                          <ShieldCheck
                            size={15}
                          />
                          Admin panel
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleLogout()
                        }
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-300 hover:bg-white/[0.07]"
                      >
                        <LogOut size={15} />
                        Log out
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() =>
                        setProfileOpen(false)
                      }
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/[0.07]"
                    >
                      <LogIn size={15} />
                      Admin login
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
