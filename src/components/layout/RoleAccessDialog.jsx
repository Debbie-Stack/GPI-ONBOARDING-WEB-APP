import { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { demoPasskeys } from "../../data/mockData";
import Modal from "../ui/Modal";

const departments = [
  "Engineering",
  "Front-end Developer",
  "Software Developer",
  "Automation",
  "Back-end Developer",
];

export default function RoleAccessDialog({
  role,
  initialProfile,
  open,
  onCancel,
  onSuccess,
}) {
  const [errorState, setErrorState] = useState({ roleId: null, message: "" });
  const error = errorState.roleId === role?.id ? errorState.message : "";

  if (!role) return null;

  function cancel() {
    setErrorState({ roleId: null, message: "" });
    onCancel();
  }

  function submit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const passkey = String(formData.get("passkey")).trim();
    const firstName = String(formData.get("firstName")).trim();
    const surname = String(formData.get("surname")).trim();
    if (!firstName || !surname) {
      setErrorState({
        roleId: role.id,
        message: "Enter a first name and surname to continue.",
      });
      return;
    }
    if (passkey.toUpperCase() !== demoPasskeys[role.id]) {
      setErrorState({
        roleId: role.id,
        message:
          "That passkey does not match this demo role. Try the role-specific demo passkey below.",
      });
      return;
    }

    setErrorState({ roleId: null, message: "" });
    onSuccess({
      firstName,
      surname,
      department: role.id === "hr" ? "HR" : String(formData.get("department")),
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) cancel();
      }}
      title={`Set up ${role.label}`}
      description="Enter this demo profile’s details and role-specific passkey to continue."
    >
      <form className="role-access-form" onSubmit={submit}>
        <div className="role-access-grid">
          <label>
            First name
            <input
              name="firstName"
              required
              autoComplete="given-name"
              defaultValue={initialProfile?.firstName || ""}
              placeholder="e.g. Ama"
            />
          </label>
          <label>
            Surname
            <input
              name="surname"
              required
              autoComplete="family-name"
              defaultValue={initialProfile?.surname || ""}
              placeholder="e.g. Mensah"
            />
          </label>
        </div>
        {role.id === "hr" ? (
          <div className="fixed-department-field">
            <span>Department in GPI</span>
            <strong>HR</strong>
          </div>
        ) : (
          <label>
            Department in GPI
            <select
              name="department"
              required
              defaultValue={
                departments.includes(initialProfile?.department)
                  ? initialProfile.department
                  : ""
              }
            >
              <option value="" disabled>
                Select a department
              </option>
              {departments.map((department) => (
                <option value={department} key={department}>
                  {department}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Role passkey
          <input
            name="passkey"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Enter this role’s demo passkey"
          />
        </label>
        <div className="role-passkey-hint">
          <KeyRound size={14} />
          <span>
            Demo passkey for {role.label}: <code>{demoPasskeys[role.id]}</code>
          </span>
        </div>
        {error && (
          <p className="role-access-error" role="alert">
            {error}
          </p>
        )}
        <p className="role-access-note">
          <ShieldCheck size={14} /> Demo-only access gate. Names and department
          stay in this browser session; this is not secure authentication.
        </p>
        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={cancel}>
            Cancel
          </button>
          <button className="primary-button" type="submit">
            Continue to dashboard
          </button>
        </div>
      </form>
    </Modal>
  );
}
