"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { submitProjectRequest, discardUpload } from "@/app/actions";
import { useUploadThing } from "@/components/ui/uploadthing";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { format } from "date-fns";
import { DeadlineSlider } from "./DeadlineSlider";
import { Loader2, Calendar as CalendarIcon, School, GraduationCap } from "lucide-react";
import { BUDGETS, CLASSES, NEEDS, type Side } from "@/lib/utils/helpers";

const SIDES = [
  { id: "stem", label: "STEM", who: "School · Class 6–12", icon: <School size={28} strokeWidth={1.5} /> },
  { id: "eng", label: "ENG", who: "College · B.Tech / Diploma", icon: <GraduationCap size={28} strokeWidth={1.5} /> },
] as const;

// What belongs to one side only: cleared when the student switches, the other side has different lists
const FRESH_SIDE = { needs: [] as string[], budgetBand: "", branchAnswers: {} as Record<string, string> };

export function SubmitForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [starting, setStarting] = useState(false); // covers the gap between picking a file and the first progress event
  const { startUpload, isUploading: uploading } = useUploadThing("projectFiles", {
    onUploadProgress: setUploadPct,
    onClientUploadComplete: (res) => {
      if (res?.[0]) {
        updateForm("files", [res[0].serverData]); // with the stamp the server asks for (lib/upload-sign.ts)
        setFileError(null);
      }
    },
    onUploadError: (error: Error) => setFileError(`Upload failed: ${error.message}`),
  });
  const isUploading = uploading || starting;
  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again after an error
    if (!file) return;
    if (file.size > 16 * 1024 * 1024) { setFileError("That file is over 16MB. Please pick a smaller one."); return; } // same cap as projectFiles in lib/uploadthing.ts
    setFileError(null);
    setUploadPct(0);
    setStarting(true);
    startUpload([file]).finally(() => setStarting(false));
  };

  // Form State
  const [formData, setFormData] = useState({
    category: "",
    title: "",
    description: "",
    needs: [] as string[],
    techNotes: "",
    deadline: "",
    budgetBand: "",
    files: [] as any[],
    studentName: "",
    college: "",
    phone: "",
    whatsapp: "",
    email: "",
    extraNotes: "",
    branchAnswers: {} as Record<string, string>,
  });

  const [loaded, setLoaded] = useState(false);
  const [usePhoneForWhatsApp, setUsePhoneForWhatsApp] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initialize state on mount (prioritize URL params over localStorage)
  useEffect(() => {
    let initialData = {
      category: "",
      title: "",
      description: "",
      needs: [] as string[],
      techNotes: "",
      deadline: "",
      budgetBand: "",
      files: [] as any[],
      studentName: "",
      college: "",
      phone: "",
      whatsapp: "",
      email: "",
      extraNotes: "",
      branchAnswers: {} as Record<string, string>,
    };

    // 1. Load from localStorage if present
    const saved = localStorage.getItem("src_form_draft");
    if (saved) {
      try {
        initialData = { ...initialData, ...JSON.parse(saved) };
      } catch (e) {}
    }
    // Drafts from before STEM / ENG hold a project type and its answers: those start over at step 1
    if (initialData.category !== "stem" && initialData.category !== "eng") initialData = { ...initialData, ...FRESH_SIDE, category: "" };

    // 2. Override with URL params if present
    const queryCategory = searchParams?.get("category");
    const queryTitle = searchParams?.get("title");
    const queryDescription = searchParams?.get("description");
    
    // A plain visit starts at step 1 even with a draft (its type stays picked). Never setStep(1) here:
    // the replaceState below reruns this with no params, and that would undo the card's jump to step 2.
    if (queryCategory === "stem" || queryCategory === "eng") {
      if (queryCategory !== initialData.category) initialData = { ...initialData, ...FRESH_SIDE };
      initialData.category = queryCategory;
      if (queryTitle) initialData.title = queryTitle.toUpperCase(); // same as typing it in the box
      if (queryDescription) initialData.description = queryDescription;
      setStep(2);
      // Used once: with the project still in the address, a refresh would undo what the student changed
      localStorage.setItem("src_form_draft", JSON.stringify(initialData));
      window.history.replaceState(null, "", window.location.pathname);
    }

    setFormData(initialData);
    setLoaded(true);
  }, [searchParams]);

  // Save to localStorage on change
  useEffect(() => {
    if (loaded) localStorage.setItem("src_form_draft", JSON.stringify(formData)); // not before the draft is read, or the empty form replaces it
  }, [formData, loaded]);

  const updateForm = (key: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateBranch = (key: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      branchAnswers: { ...prev.branchAnswers, [key]: value }
    }));
  };

  const handleCategorySelect = (id: Side) => {
    setFormData((prev) => (prev.category === id ? prev : { ...prev, ...FRESH_SIDE, category: id }));
    setStep(2);
  };

  const toggleNeed = (id: string) =>
    updateForm("needs", formData.needs.includes(id) ? formData.needs.filter((n) => n !== id) : [...formData.needs, id]);

  const side: Side = formData.category === "stem" ? "stem" : "eng";
  const stem = side === "stem";

  const validateStep2 = () => formData.title && formData.description && formData.needs.length > 0;
  const validateStep3 = () => formData.deadline && formData.budgetBand;
  const validateStep4 = () => {
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) || (stem && !formData.email.trim()); // school students may have none
    const isValidPhone = /^\d{10}$/.test(formData.phone);
    const isValidWhatsApp = usePhoneForWhatsApp || /^\d{10}$/.test(formData.whatsapp);
    return formData.studentName && formData.college && isValidPhone && isValidWhatsApp && isValidEmail && (!stem || formData.branchAnswers.class);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    const result = await submitProjectRequest({
      ...formData,
      whatsapp: usePhoneForWhatsApp ? formData.phone : formData.whatsapp,
    });
    if (result.success) {
      localStorage.removeItem("src_form_draft");
      router.push(`/submitted?code=${result.refCode}`);
    } else {
      setError(result.error);
      setIsSubmitting(false);
    }
  };

  // Completeness Meter Logic
  const wordCount = formData.description.trim().split(/\s+/).filter(w => w.length > 0).length;
  const hasFile = formData.files.length > 0;
  let completenessMessage = "Add a few more lines so we can understand your idea";
  let completenessColor = "var(--flag)";
  if (wordCount >= 80 && hasFile) {
    completenessMessage = "Very clear — we probably won't need to call you";
    completenessColor = "var(--go)";
  } else if (wordCount >= 30 || hasFile) {
    completenessMessage = "Good — this explains the basic idea";
    completenessColor = "var(--ink)";
  }

  // If category is cleared or empty, force back to step 1
  const effectiveStep = formData.category ? step : 1;

  return (
    <div className="w-full relative overflow-x-clip pb-6">
      {/* Progress Bar */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className="h-1.5 flex-1 rounded-full transition-all duration-300"
            style={{ background: s <= effectiveStep ? "var(--hi)" : "var(--rule)" }}
          />
        ))}
      </div>

      <div className="flex justify-between text-sm font-semibold mb-8 text-[var(--mute)]">
        <span>Step {effectiveStep} of 4</span>
        <span className="font-normal">About 3 minutes</span>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
          {error}
        </div>
      )}

      {/* STEP 1: Category */}
      {effectiveStep === 1 && (
        <div className="animate-in slide-in-from-right-4 fade-in duration-200">
          <h2 className="font-display text-3xl font-extrabold mb-6 text-[var(--ink)]"><span className="hl">Is it a school or a college project?</span></h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SIDES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategorySelect(cat.id)}
                className="press flex items-center gap-4 p-5 md:p-6 text-left rounded-2xl border hover:border-[var(--ink)] hover:bg-[var(--hi-soft)] transition-colors duration-150 bg-white"
                style={{ borderColor: formData.category === cat.id ? "var(--ink)" : "var(--rule)", background: formData.category === cat.id ? "var(--hi-soft)" : undefined }}
              >
                <div className="grid place-items-center w-12 h-12 shrink-0 rounded-full bg-[var(--hi)] text-[var(--ink)]">{cat.icon}</div>
                <div>
                  <div className="font-semibold text-[var(--ink)]">{cat.label}</div>
                  <div className="text-sm text-[var(--mute)]">{cat.who}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: Project Details */}
      {effectiveStep === 2 && (
        <div className="animate-in slide-in-from-right-4 fade-in duration-200 space-y-8">
          <h2 className="font-display text-3xl font-extrabold text-[var(--ink)]"><span className="hl">About the Project</span></h2>
          
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[var(--ink)]">Project Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => updateForm("title", e.target.value.toUpperCase())}
              placeholder={stem ? "e.g. Automatic Street Light" : "e.g. Smart Attendance System"}
              className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
              style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-[var(--ink)]">Describe your project *</label>
            <textarea
              value={formData.description}
              onChange={(e) => updateForm("description", e.target.value)}
              placeholder={stem
                ? "e.g. A model of a street light that switches on by itself when it gets dark. It is for our school science exhibition."
                : "e.g. A face recognition system for our college lab that automatically marks attendance when a student enters the room. The system should store records and let the HOD download reports."}
              rows={5}
              className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
              style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
            />
            <div className="flex justify-between items-center text-xs mt-1">
              <span style={{ color: completenessColor }}>{completenessMessage}</span>
              <span className="text-[var(--mute)]">{wordCount} words</span>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[var(--ink)]">What do you need from us? *</legend>
            <p className="text-sm text-[var(--mute)]">Tick all that apply.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {Object.entries(NEEDS[side]).map(([id, label]) => {
                const on = formData.needs.includes(id);
                return (
                  <label
                    key={id}
                    className="press flex items-center gap-3 p-3 rounded-xl border text-sm cursor-pointer transition-colors"
                    style={{ borderColor: on ? "var(--ink)" : "var(--rule)", background: on ? "var(--hi)" : "var(--paper)", color: "var(--ink)" }}
                  >
                    <input type="checkbox" checked={on} onChange={() => toggleNeed(id)} className="w-4 h-4 shrink-0" />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="sticky bottom-0 z-20 -mx-6 px-6 py-3 bg-white/95 border-t border-[var(--rule)] flex justify-between gap-3 md:static md:mx-0 md:px-0 md:pt-6 md:border-0 md:bg-transparent" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <button onClick={() => setStep(1)} className="press h-12 px-6 rounded-full border border-[var(--rule)] bg-white hover:bg-gray-50 text-[var(--ink)] font-semibold transition-colors">
              Back
            </button>
            <button 
              onClick={() => setStep(3)} 
              disabled={!validateStep2()}
              className="press h-12 px-7 rounded-full bg-[var(--hi)] text-[var(--ink)] font-bold disabled:opacity-40 transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Timeline, Budget, Files */}
      {effectiveStep === 3 && (
        <div className="animate-in slide-in-from-right-4 fade-in duration-200 space-y-8">
          <h2 className="font-display text-3xl font-extrabold text-[var(--ink)]"><span className="hl">Logistics</span></h2>
          
          <div className="space-y-2 relative" ref={datePickerRef}>
            <p className="text-sm font-semibold text-[var(--ink)]">{stem ? "How many days until your exhibition or submission? *" : "How many days until your deadline? *"}</p>
            <DeadlineSlider deadline={formData.deadline} onChange={(iso) => updateForm("deadline", iso)} />
            <button
              type="button"
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] underline underline-offset-4"
            >
              <CalendarIcon className="w-4 h-4" />
              {formData.deadline ? `Exact date: ${format(new Date(formData.deadline), "PPP")}` : "Pick an exact date instead"}
            </button>
            
            {showDatePicker && (
              <div className="absolute z-30 top-full mt-2 left-0 bg-white border rounded-2xl p-3 shadow-lg" style={{ borderColor: "var(--rule)" }}>
                <DayPicker 
                  mode="single"
                  selected={formData.deadline ? new Date(formData.deadline) : undefined}
                  onSelect={(date) => {
                    if (date) {
                      updateForm("deadline", format(date, "yyyy-MM-dd"));
                      setShowDatePicker(false);
                    }
                  }}
                  disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                  style={{ 
                    "--rdp-accent-color": "var(--ink)", 
                    "--rdp-background-color": "var(--ink)",
                    "--rdp-accent-background-color": "var(--ink)"
                  } as React.CSSProperties}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-[var(--ink)]">Budget range *</label>
            <select
              value={formData.budgetBand}
              onChange={(e) => updateForm("budgetBand", e.target.value)}
              className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all appearance-none"
              style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
            >
              <option value="" disabled>Select a range</option>
              {Object.entries(BUDGETS[side]).map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-[var(--ink)]">Attach file (optional)</label>
            <p className="text-sm text-[var(--mute)] mb-2">
              {stem ? "Got a worksheet from school, a sketch or a photo of your idea? Attach it here." : "Most colleges give a project synopsis or problem statement. Attach it, or your PPT, here."}{" "}
              <strong>1 file only, under 16MB</strong> (PDF/DOC/PPT/PNG/JPG).
            </p>
            
            {formData.files.length === 0 && (
              <label
                className={`flex flex-col items-center gap-3 p-6 border border-dashed rounded-xl transition-colors ${isUploading ? "bg-[var(--hi-soft)] cursor-wait" : "bg-white hover:bg-[var(--hi-soft)] cursor-pointer"}`}
                style={{ borderColor: isUploading ? "var(--hi)" : "var(--rule)" }}
              >
                <input type="file" className="sr-only" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={pickFile} disabled={isUploading} />
                {isUploading ? (
                  <>
                    <Loader2 className="animate-spin text-[var(--ink)]" size={28} />
                    <p className="text-sm font-semibold text-[var(--ink)]">Uploading… {uploadPct}%</p>
                    <div className="w-full max-w-xs h-1.5 rounded-full bg-white overflow-hidden">
                      <div className="h-full bg-[var(--hi)] transition-[width] duration-200" style={{ width: `${uploadPct}%` }} />
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-[var(--ink)]">📎 Click anywhere here to select your file</p>
                    <p className="text-xs text-[var(--mute)]">1 file · Max 16MB · PDF, DOC, PPT, PNG, JPG</p>
                  </>
                )}
                {fileError && <p className="text-red-600 text-sm">{fileError}</p>}
              </label>
            )}

            {formData.files.length > 0 && (
              <div className="mt-4 space-y-2">
                {formData.files.map((f, i) => (
                  <div key={i} className="flex justify-between items-center p-3 border bg-white text-sm" style={{ borderColor: "var(--rule)" }}>
                    <span className="truncate max-w-[80%] font-mono">{f.name}</span>
                    <button 
                      onClick={() => { discardUpload(f); updateForm("files", formData.files.filter((_, idx) => idx !== i)); }}
                      className="text-red-500 font-bold px-2 hover:bg-red-50 rounded"
                    >✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sticky bottom-0 z-20 -mx-6 px-6 py-3 bg-white/95 border-t border-[var(--rule)] flex justify-between gap-3 md:static md:mx-0 md:px-0 md:pt-6 md:border-0 md:bg-transparent" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <button onClick={() => setStep(2)} className="press h-12 px-6 rounded-full border border-[var(--rule)] bg-white hover:bg-gray-50 text-[var(--ink)] font-semibold transition-colors">
              Back
            </button>
            <button 
              onClick={() => setStep(4)} 
              disabled={!validateStep3() || isUploading}
              className="press h-12 px-7 rounded-full bg-[var(--hi)] text-[var(--ink)] font-bold disabled:opacity-40 transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Contact */}
      {effectiveStep === 4 && (
        <div className="animate-in slide-in-from-right-4 fade-in duration-200 space-y-8">
          <h2 className="font-display text-3xl font-extrabold text-[var(--ink)]"><span className="hl">How to reach you</span></h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[var(--ink)]">Your name *</label>
              <input
                type="text"
                value={formData.studentName}
                onChange={(e) => updateForm("studentName", e.target.value.toUpperCase())}
                className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
                style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[var(--ink)]">{stem ? "School *" : "College / University *"}</label>
              <input
                type="text"
                value={formData.college}
                onChange={(e) => updateForm("college", e.target.value.toUpperCase())}
                className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
                style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
              />
            </div>
          </div>

          {stem && (
            <div className="space-y-2">
              <label htmlFor="class" className="text-sm font-semibold text-[var(--ink)]">Class *</label>
              <select
                id="class"
                value={formData.branchAnswers.class || ""}
                onChange={(e) => updateBranch("class", e.target.value)}
                className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all appearance-none"
                style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
              >
                <option value="" disabled>Select your class</option>
                {CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[var(--ink)]">{stem ? "Phone number, yours or a parent's (10 digits) *" : "Phone number (10 digits) *"}</label>
              <input
                type="tel"
                maxLength={10}
                placeholder="9876543210"
                value={formData.phone}
                onChange={(e) => updateForm("phone", e.target.value.replace(/\D/g, ""))}
                className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
                style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
              />
              <div className="flex items-center gap-2 mt-2">
                <input 
                  type="checkbox" 
                  id="wa-check"
                  checked={usePhoneForWhatsApp}
                  onChange={(e) => setUsePhoneForWhatsApp(e.target.checked)}
                  className="w-4 h-4"
                />
                <label htmlFor="wa-check" className="text-sm text-[var(--ink)] cursor-pointer">Same as phone number for WhatsApp</label>
              </div>
            </div>

            {!usePhoneForWhatsApp && (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[var(--ink)]">WhatsApp number (10 digits) *</label>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  value={formData.whatsapp}
                  onChange={(e) => updateForm("whatsapp", e.target.value.replace(/\D/g, ""))}
                  className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
                  style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-[var(--ink)]">{stem ? "Email address (optional)" : "Email address *"}</label>
            <input
              type="email"
              placeholder="you@domain.com"
              value={formData.email}
              onChange={(e) => updateForm("email", e.target.value)}
              className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
              style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
            />
          </div>

          <div className="space-y-2 pt-4">
            <label className="text-sm font-semibold text-[var(--ink)]">Anything else you want to add (optional)</label>
            <textarea
              value={formData.extraNotes}
              onChange={(e) => updateForm("extraNotes", e.target.value)}
              rows={3}
              className="w-full p-3 rounded-xl border outline-none focus:border-[var(--ink)] focus:ring-4 focus:ring-[var(--hi-soft)] transition-all"
              style={{ borderColor: "var(--rule)", background: "var(--paper)" }}
            />
          </div>

          <div className="sticky bottom-0 z-20 -mx-6 px-6 py-3 bg-white/95 border-t border-[var(--rule)] flex justify-between gap-3 md:static md:mx-0 md:px-0 md:pt-6 md:bg-transparent" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <button onClick={() => setStep(3)} className="press h-12 px-6 rounded-full border border-[var(--rule)] bg-white hover:bg-gray-50 text-[var(--ink)] font-semibold transition-colors">
              Back
            </button>
            <button 
              onClick={handleSubmit} 
              disabled={!validateStep4() || isSubmitting}
              className="press h-12 px-7 rounded-full bg-[var(--hi)] text-[var(--ink)] font-bold disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? "Sending..." : "Send project request"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
