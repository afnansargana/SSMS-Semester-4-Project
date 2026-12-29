import axios from "axios";
import {
  getUser,
  saveUser,
  errorText,
} from "../lib/auth";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Boxes,
  Camera,
  FolderKanban,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";

// Ye function technology ki value ko aik array mein convert karta hai.
function getTechnologies(value) {
  // Agar value pehlay se array hai.
  if (Array.isArray(value)) {
    const technologies = value
      .map((technology) => {
        if (typeof technology === "string") {
          return technology;
        }

        return technology?.name;
      })
      .filter(Boolean);

    return technologies;
  }

  // Agar value text hai to commas, semicolons aur line breaks par split karta hai.
  if (typeof value === "string") {
    const technologies = value
      .split(/[,;\n]/)
      .map((technology) => technology.trim())
      .filter(Boolean);

    return technologies;
  }

  // Agar value kisi samajhne wali format mein nahi hai.
  return [];
}

// Ye component admin dashboard par aik summary card banata hai.
function SummaryCard({
  label,
  value,
  icon: Icon,
}) {
  return (
    <article className="glass flex items-center gap-3 p-4">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300/10 text-cyan-200">
        <Icon size={20} />
      </span>
      <div>
        <p className="text-xs text-slate-400">
          {label}
        </p>
        <strong className="text-xl">
          {value}
        </strong>
      </div>
    </article>
  );
}

// Profile picture frame ki fixed width aur height.
const AVATAR_FRAME_SIZE = 180;

// Ye function drag ki hui picture ko frame ke bahar jane se rokta hai.
function clampAvatarOffset(
  offset,
  imageSize,
  zoom,
) {
  const scale =
    Math.max(
      AVATAR_FRAME_SIZE / imageSize.width,
      AVATAR_FRAME_SIZE / imageSize.height,
    ) * zoom;
  const maxX = Math.max(
    0,
    (imageSize.width * scale -
      AVATAR_FRAME_SIZE) /
      2,
  );
  const maxY = Math.max(
    0,
    (imageSize.height * scale -
      AVATAR_FRAME_SIZE) /
      2,
  );
  return {
    x: Math.max(
      -maxX,
      Math.min(maxX, offset.x),
    ),
    y: Math.max(
      -maxY,
      Math.min(maxY, offset.y),
    ),
  };
}

// Ye function selected picture ko crop karke 512px square image banata hai.
function cropAvatar(file, zoom, offset) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    const cleanup = () =>
      URL.revokeObjectURL(objectUrl);
    image.onerror = () => {
      cleanup();
      reject(
        new Error(
          "Could not read the selected picture.",
        ),
      );
    };
    image.onload = () => {
      try {
        const scale =
          Math.max(
            AVATAR_FRAME_SIZE /
              image.naturalWidth,
            AVATAR_FRAME_SIZE /
              image.naturalHeight,
          ) * zoom;
        const cropSize =
          AVATAR_FRAME_SIZE / scale;
        const imageLeft =
          (AVATAR_FRAME_SIZE -
            image.naturalWidth * scale) /
            2 +
          offset.x;
        const imageTop =
          (AVATAR_FRAME_SIZE -
            image.naturalHeight * scale) /
            2 +
          offset.y;
        const sourceX = Math.max(
          0,
          Math.min(
            image.naturalWidth - cropSize,
            -imageLeft / scale,
          ),
        );
        const sourceY = Math.max(
          0,
          Math.min(
            image.naturalHeight - cropSize,
            -imageTop / scale,
          ),
        );
        const canvas =
          document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext("2d");
        if (!context)
          throw new Error(
            "Could not prepare the profile picture.",
          );
        context.drawImage(
          image,
          sourceX,
          sourceY,
          cropSize,
          cropSize,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        canvas.toBlob(
          (blob) => {
            cleanup();
            if (blob) resolve(blob);
            else
              reject(
                new Error(
                  "Could not crop the selected picture.",
                ),
              );
          },
          file.type,
          0.92,
        );
      } catch (error) {
        cleanup();
        reject(error);
      }
    };
    image.src = objectUrl;
  });
}

// Har profile ke liye name, role aur profile picture edit karne wala component.
function ProfileEditor({
  profile,
  saving,
  actionPending,
  isCurrentUser,
  onSave,
  onResendVerification,
  onDeleteAccount,
}) {
  const fileInputRef = useRef(null);
  const dragRef = useRef(null);
  const [fullName, setFullName] = useState(
    profile.full_name || "",
  );
  const [role, setRole] = useState(
    profile.role || "viewer",
  );
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(
    profile.avatar_url || "",
  );
  const [imageSize, setImageSize] = useState({
    width: 0,
    height: 0,
  });
  const [zoom, setZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({
    x: 0,
    y: 0,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    // Institution settings change hon to form mein bhi update ho jayen.
    // Agar koi nayi picture select nahi hui.
    if (!file) {
      setPreview(profile.avatar_url || "");
      setImageSize({ width: 0, height: 0 });
      setZoom(1);
      setCropOffset({ x: 0, y: 0 });
      return;
    }

    // Browser mein nayi picture ka temporary preview URL banaya jata hai.
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setImageSize({ width: 0, height: 0 });
    setZoom(1);
    setCropOffset({ x: 0, y: 0 });

    // Component change hone par temporary preview URL clean hota hai.
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, profile.avatar_url]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    // Form submit se pehle display name validate kiya jata hai.
    if (fullName.trim().length < 2) {
      setError(
        "Enter a name with at least 2 characters.",
      );
      return;
    }

    // Sirf allowed picture formats ko accept kiya jata hai.
    if (
      file &&
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      setError(
        "Choose a JPG, PNG or WebP image.",
      );
      return;
    }

    // Picture ka maximum size 5 MB hai.
    if (file && file.size > 5 * 1024 * 1024) {
      setError(
        "Profile pictures must be 5 MB or smaller.",
      );
      return;
    }
    try {
      const avatarBlob = file
        ? await cropAvatar(
            file,
            zoom,
            cropOffset,
          )
        : null;

      // Cropped picture ko upload ke liye File object banaya jata hai.
      const avatarFile = avatarBlob
        ? new File(
            [avatarBlob],
            `avatar.${file.type.split("/")[1]}`,
            {
              type: avatarBlob.type,
            },
          )
        : null;
      const result = await onSave(profile, {
        fullName: fullName.trim(),
        role,
        avatarFile,
      });
      if (result?.error) {
        setError(result.error);
        return;
      }
      setFile(null);
    } catch (saveError) {
      setError(
        saveError.message ||
          "Profile update failed.",
      );
    }
  };

  const scale = imageSize.width
    ? Math.max(
        AVATAR_FRAME_SIZE / imageSize.width,
        AVATAR_FRAME_SIZE / imageSize.height,
      ) * zoom
    : 1;
  const renderedWidth = imageSize.width * scale;
  const renderedHeight =
    imageSize.height * scale;
  const startDrag = (event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(
      event.pointerId,
    );
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      offset: cropOffset,
    };
  };
  const moveDrag = (event) => {
    if (!dragRef.current || !imageSize.width) {
      return;
    }
    const bounds =
      event.currentTarget.getBoundingClientRect();
    const ratio =
      AVATAR_FRAME_SIZE / bounds.width;
    const next = {
      x:
        dragRef.current.offset.x +
        (event.clientX - dragRef.current.x) *
          ratio,
      y:
        dragRef.current.offset.y +
        (event.clientY - dragRef.current.y) *
          ratio,
    };
    setCropOffset(
      clampAvatarOffset(next, imageSize, zoom),
    );
  };
  const stopDrag = () => {
    dragRef.current = null;
  };

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-xl border border-white/10 bg-slate-950/30 p-4 md:grid-cols-[minmax(190px,1fr)_minmax(150px,.8fr)_minmax(190px,1fr)_auto] md:items-end"
    >
      <div className="flex items-center gap-3">
        <input
          ref={fileInputRef}
          className="sr-only"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            setFile(
              event.target.files?.[0] || null,
            );
            event.target.value = "";
          }}
        />
        <button
          type="button"
          aria-label={`Choose a profile picture for ${profile.email || "this account"}`}
          onClick={() =>
            fileInputRef.current?.click()
          }
          className="group relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-violet-600 font-bold"
        >
          {preview ? (
            <img
              src={preview}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            (
              fullName.trim()[0] ||
              profile.email?.[0] ||
              "?"
            ).toUpperCase()
          )}
          <span className="absolute inset-0 grid place-items-center bg-black/55 text-white opacity-0 transition group-hover:opacity-100">
            <Camera size={19} />
          </span>
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {profile.email || "No email"}
          </p>
          <p className="text-xs text-cyan-200">
            Click photo to change
          </p>
        </div>
      </div>
      <label className="block text-xs text-slate-400">
        Display name
        <input
          className="inp mt-1"
          value={fullName}
          onChange={(event) =>
            setFullName(event.target.value)
          }
          maxLength={80}
        />
      </label>
      <label className="block text-xs text-slate-400">
        Access
        <select
          className="inp mt-1"
          value={role}
          onChange={(event) =>
            setRole(event.target.value)
          }
        >
          <option value="viewer">Viewer</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      <button
        className="btn h-10"
        disabled={saving}
      >
        <Save size={15} />
        {saving ? "Saving…" : "Save"}
      </button>
      <div className="flex flex-wrap gap-2 md:col-span-4">
        <button
          type="button"
          className="btn h-9"
          disabled={
            actionPending || !profile.email
          }
          onClick={() =>
            onResendVerification(profile)
          }
        >
          <Mail size={14} />
          {actionPending
            ? "Please wait…"
            : "Resend verification"}
        </button>
        <button
          type="button"
          className="flex h-9 items-center gap-2 rounded-lg border border-rose-400/25 px-3 text-xs text-rose-200 transition hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={
            actionPending || isCurrentUser
          }
          title={
            isCurrentUser
              ? "You cannot delete the account you are currently using."
              : "Delete this account’s login access"
          }
          onClick={() =>
            onDeleteAccount(profile)
          }
        >
          <Trash2 size={14} />
          Delete account
        </button>
        {isCurrentUser && (
          <span className="self-center text-xs text-slate-500">
            Current signed-in account
          </span>
        )}
      </div>
      {file && (
        <div className="space-y-3 rounded-xl border border-cyan-300/15 bg-slate-950/30 p-4 md:col-span-4">
          <div>
            <h3 className="text-sm font-semibold text-cyan-200">
              Adjust profile photo
            </h3>
            <p className="text-xs text-slate-400">
              Drag the image inside the frame to
              position it; use the slider to
              zoom.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <div
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={stopDrag}
              onPointerCancel={stopDrag}
              className="relative shrink-0 cursor-grab overflow-hidden rounded-full border-2 border-cyan-300/70 bg-slate-900 active:cursor-grabbing"
              style={{
                width: AVATAR_FRAME_SIZE,
                height: AVATAR_FRAME_SIZE,
                touchAction: "none",
              }}
            >
              <img
                src={preview}
                alt="Photo crop preview"
                draggable="false"
                onLoad={(event) =>
                  setImageSize({
                    width:
                      event.currentTarget
                        .naturalWidth,
                    height:
                      event.currentTarget
                        .naturalHeight,
                  })
                }
                className="pointer-events-none absolute max-w-none select-none"
                style={{
                  width: renderedWidth,
                  height: renderedHeight,
                  left: `calc(50% - ${renderedWidth / 2}px + ${cropOffset.x}px)`,
                  top: `calc(50% - ${renderedHeight / 2}px + ${cropOffset.y}px)`,
                }}
              />
            </div>
            <label className="block w-full max-w-sm text-xs text-slate-300">
              Zoom · {zoom.toFixed(1)}×
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => {
                  const nextZoom = Number(
                    event.target.value,
                  );
                  setZoom(nextZoom);
                  if (imageSize.width)
                    setCropOffset((offset) =>
                      clampAvatarOffset(
                        offset,
                        imageSize,
                        nextZoom,
                      ),
                    );
                }}
                className="mt-3 w-full accent-cyan-400"
              />
            </label>
          </div>
        </div>
      )}
      {error && (
        <p
          className="text-xs text-rose-300 md:col-span-4"
          role="alert"
        >
          {error}
        </p>
      )}
    </form>
  );
}

// Admin panel ka main page component.
export default function Admin() {
  const [items, setItems] = useState([]);
  const projectMetadataAvailable = true;
  const user = getUser();
  const [profiles, setProfiles] = useState([]);
  const [profilesLoading, setProfilesLoading] =
    useState(true);
  const [profileSaving, setProfileSaving] =
    useState(false);
  const [profileError, setProfileError] =
    useState(null);
  const [institution, setInstitution] =
    useState({
      saving: false,
      error: null,
    });

  const fetchProfiles = async () => {
    try {
      const res = await axios.get("/profiles");
      setProfiles(res.data);
      setProfileError(null);
    } catch (err) {
      setProfileError(errorText(err));
    }
    setProfilesLoading(false);
  };
  const [profileNotice, setProfileNotice] =
    useState("");
  const [
    profileActionError,
    setProfileActionError,
  ] = useState("");
  const [actionPendingId, setActionPendingId] =
    useState(null);
  const [institutionForm, setInstitutionForm] =
    useState({
      universityName:
        "The Islamia University Of Bhawalpur",
      campusName: "Baghdadul - Jaded Campus",
    });
  const [
    institutionNotice,
    setInstitutionNotice,
  ] = useState("");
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
  useEffect(() => {
    // Page open hote hi students, accounts aur institution settings load hoti hain.
    fetchProfiles();
    axios
      .get("/students")
      .then((res) => setItems(res.data))
      .catch((err) => console.log(err));
    axios
      .get("/institution")
      .then((res) =>
        setInstitutionForm({
          universityName:
            res.data.university_name,
          campusName: res.data.campus_name,
        }),
      )
      .catch((err) =>
        setInstitution({
          saving: false,
          error: errorText(err),
        }),
      );
  }, []);
  const technologyCounts = useMemo(() => {
    const counts = new Map();

    // Har project ki technologies ko count karta hai.
    projects.forEach((project) =>
      getTechnologies(
        project.technologies,
      ).forEach((technology) => {
        const name = technology.trim();

        if (name) {
          counts.set(
            name,
            (counts.get(name) || 0) + 1,
          );
        }
      }),
    );

    // Most used technology sab se pehle aur equal count par alphabetically show hoti hai.
    return [...counts].sort(
      (a, b) =>
        b[1] - a[1] || a[0].localeCompare(b[0]),
    );
  }, [projects]);

  // Ye function profile ki information aur optional picture save karta hai.
  const saveProfile = async (
    profile,
    changes,
  ) => {
    let avatarUrl = profile.avatar_url || null;
    let avatarPath =
      profile.avatar_path || null;
    if (changes.avatarFile) {
      const extension = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      }[changes.avatarFile.type];
      if (!extension)
        return {
          error:
            "Choose a JPG, PNG or WebP image.",
        };
      const form = new FormData();
      form.append("avatar", changes.avatarFile);
      try {
        const uploaded = await axios.post(
          "/upload/avatar",
          form,
        );
        avatarPath = uploaded.data.path;
        avatarUrl = uploaded.data.url;
      } catch (err) {
        return { error: errorText(err) };
      }
    }

    setProfileSaving(true);
    try {
      await axios.patch(
        `/profiles/${profile.id}`,
        {
          fullName: changes.fullName,
          role: changes.role,
          avatarUrl,
          avatarPath,
        },
      );
    } catch (err) {
      setProfileError(errorText(err));
      return { error: errorText(err) };
    } finally {
      setProfileSaving(false);
    }

    if (
      profile.avatar_path &&
      profile.avatar_path !== avatarPath
    ) {
      setProfileNotice(
        "Profile saved. Previous avatar file may be removed from server/uploads.",
      );
    } else {
      setProfileNotice("Profile saved.");
    }

    await fetchProfiles();
    // Apna profile badla ho to sidebar bhi update hota hai
    if (profile.id === user?.id) {
      const res = await axios.get("/auth/me");
      saveUser(res.data.user);
      if (res.data.user.role !== "admin")
        window.location.reload();
      window.dispatchEvent(
        new Event("data-changed"),
      );
    }
    return {};
  };

  const resendVerification = async (
    profile,
  ) => {
    setProfileNotice("");
    setProfileActionError("");
    setActionPendingId(profile.id);
    try {
      setProfileActionError(
        "Email verification resend is unavailable until SMTP email delivery is configured in the Node.js backend.",
      );
    } catch (error) {
      setProfileActionError(
        `Verification email could not be sent: ${errorText(error)}`,
      );
    } finally {
      setActionPendingId(null);
    }
  };

  const deleteAccount = async (profile) => {
    if (
      !window.confirm(
        `Delete the account for ${profile.email}? Their website student and project records will not be deleted.`,
      )
    ) {
      return;
    }
    setProfileNotice("");
    setProfileActionError("");
    setActionPendingId(profile.id);
    try {
      await axios.delete(
        `/profiles/${profile.id}`,
      );
      setProfileNotice(
        `Account for ${profile.email} was deleted. Website student and project records were kept.`,
      );
      await fetchProfiles();
    } catch (error) {
      setProfileActionError(
        `Account could not be deleted: ${errorText(error)}`,
      );
    } finally {
      setActionPendingId(null);
    }
  };

  const saveInstitution = async (event) => {
    event.preventDefault();
    setInstitutionNotice("");

    // Institution form ko backend mein save karta hai.
    setInstitution({
      saving: true,
      error: null,
    });
    try {
      await axios.put(
        "/institution",
        institutionForm,
      );
      setInstitution({
        saving: false,
        error: null,
      });
      setInstitutionNotice(
        "University and campus names updated for all records.",
      );
    } catch (err) {
      setInstitution({
        saving: false,
        error: errorText(err),
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-cyan-300">
          Administrator workspace
        </p>
        <h1 className="mt-1 text-2xl font-bold">
          Admin Panel
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage student and project records,
          and review technology usage.
        </p>
      </header>

      <section className="glass space-y-4 p-5">
        <div>
          <h2 className="font-semibold">
            University & campus
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Set these once here; the names
            update across all student records
            and exports. Existing
            student/project information is
            preserved.
          </p>
        </div>
        <form
          onSubmit={saveInstitution}
          className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end"
        >
          <label className="block text-xs text-slate-400">
            University name
            <input
              className="inp mt-1"
              value={
                institutionForm.universityName
              }
              onChange={(event) =>
                setInstitutionForm(
                  (current) => ({
                    ...current,
                    universityName:
                      event.target.value,
                  }),
                )
              }
              maxLength={160}
              required
            />
          </label>
          <label className="block text-xs text-slate-400">
            Campus name
            <input
              className="inp mt-1"
              value={institutionForm.campusName}
              onChange={(event) =>
                setInstitutionForm(
                  (current) => ({
                    ...current,
                    campusName:
                      event.target.value,
                  }),
                )
              }
              maxLength={160}
              required
            />
          </label>
          <button
            className="btn h-10"
            disabled={institution.saving}
          >
            {institution.saving
              ? "Saving…"
              : "Save institution"}
          </button>
        </form>
        {institution.error && (
          <p
            className="text-sm text-rose-300"
            role="alert"
          >
            {institution.error}
          </p>
        )}
        {institutionNotice && (
          <p
            className="text-sm text-emerald-300"
            role="status"
          >
            {institutionNotice}
          </p>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Students"
          value={items.length}
          icon={Users}
        />
        <SummaryCard
          label="Projects"
          value={projects.length}
          icon={FolderKanban}
        />
        <SummaryCard
          label="Technologies tracked"
          value={technologyCounts.length}
          icon={Boxes}
        />
      </section>

      <section className="glass space-y-4 p-5">
        <div>
          <h2 className="font-semibold">
            Accounts & access
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Manage account roles and profiles,
            resend verification emails, or
            remove login access. Deleting an
            account keeps student and project
            records.
          </p>
        </div>
        <p className="rounded-lg border border-amber-300/15 bg-amber-300/[0.04] p-3 text-xs text-amber-100">
          Login email and password are not
          editable here. Users can change their
          password through the reset-email flow.
        </p>
        {profileError && (
          <p
            className="text-sm text-rose-300"
            role="alert"
          >
            {profileError}
          </p>
        )}
        {profileActionError && (
          <p
            className="text-sm text-rose-300"
            role="alert"
          >
            {profileActionError}
          </p>
        )}
        {profileNotice && (
          <p
            className="text-sm text-emerald-300"
            role="status"
          >
            {profileNotice}
          </p>
        )}
        {profilesLoading ? (
          <p className="py-4 text-sm text-slate-400">
            Loading account profiles…
          </p>
        ) : profiles.length ? (
          <div className="space-y-3">
            {profiles.map((profile) => (
              <ProfileEditor
                key={profile.id}
                profile={profile}
                saving={profileSaving}
                actionPending={
                  actionPendingId === profile.id
                }
                isCurrentUser={
                  profile.id === user?.id
                }
                onSave={saveProfile}
                onResendVerification={
                  resendVerification
                }
                onDeleteAccount={deleteAccount}
              />
            ))}
          </div>
        ) : (
          !profileError && (
            <p className="py-4 text-sm text-slate-400">
              No registered account profiles
              were found.
            </p>
          )
        )}
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={14} />
          The last Admin account cannot be
          changed to Viewer or deleted. Student
          and project data is never removed by
          account deletion.
        </p>
      </section>

      <section className="glass p-5">
        <h2 className="font-semibold">
          Admin actions
        </h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <Link
            to="/students"
            className="group rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/30 hover:bg-white/[0.06]"
          >
            <span className="flex items-center justify-between font-medium">
              Manage students and projects{" "}
              <ArrowRight
                size={16}
                className="text-cyan-300 transition group-hover:translate-x-1"
              />
            </span>
            <span className="mt-2 block text-sm text-slate-400">
              Add, edit or remove student
              records. Edit project
              technologies, grades, marks and
              group details from a student’s
              Edit form.
            </span>
          </Link>
          <Link
            to="/#technology-usage"
            className="group rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/30 hover:bg-white/[0.06]"
          >
            <span className="flex items-center justify-between font-medium">
              View Technology Usage{" "}
              <ArrowRight
                size={16}
                className="text-cyan-300 transition group-hover:translate-x-1"
              />
            </span>
            <span className="mt-2 block text-sm text-slate-400">
              Open the dashboard chart to see
              how often each technology appears
              in project records.
            </span>
          </Link>
        </div>
      </section>

      <section className="glass p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">
              Technology usage
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Counts are based on saved project
              technology lists.
            </p>
          </div>
          <Link
            to="/students"
            className="text-xs text-cyan-200 hover:text-cyan-100"
          >
            Edit from Students{" "}
            <ArrowRight
              className="ml-1 inline"
              size={13}
            />
          </Link>
        </div>
        {projectMetadataAvailable === false ? (
          <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/[0.04] p-3 text-sm text-amber-200">
            Apply the dashboard metadata
            migration to enable technology
            editing and analytics.
          </p>
        ) : technologyCounts.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {technologyCounts.map(
              ([technology, count]) => (
                <span
                  key={technology}
                  className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-1.5 text-sm text-cyan-100"
                >
                  {technology}
                  <span className="ml-2 text-xs text-slate-400">
                    {count}{" "}
                    {count === 1
                      ? "project"
                      : "projects"}
                  </span>
                </span>
              ),
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-400">
            No technologies have been saved yet.
            Add them in a student’s project
            form.
          </p>
        )}
      </section>
    </div>
  );
}
