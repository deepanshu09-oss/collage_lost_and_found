"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AtSign,
  ImagePlus,
  Loader2,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { CampusMap } from "@/components/CampusMap";
import { ColorSwatchPicker } from "@/components/ColorSwatchPicker";
import {
  CAMPUS_ZONES,
  COLOR_SWATCHES,
  CampusItem,
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  getZoneCoordinates,
} from "@/types/campusfind";

interface ReportItemModalProps {
  isOpen: boolean;
  defaultType: "lost" | "found";
  onClose: () => void;
  onCreated: (item: CampusItem) => void;
  isPreviewMode: boolean;
  currentUserId: string;
  currentUserName: string;
  currentStudentId: string;
}

export function ReportItemModal({
  isOpen,
  defaultType,
  onClose,
  onCreated,
  isPreviewMode,
  currentUserId,
  currentUserName,
  currentStudentId,
}: ReportItemModalProps) {
  const [type, setType] = useState<"lost" | "found">(defaultType);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [colorName, setColorName] = useState(COLOR_SWATCHES[0].name);
  const [colorHex, setColorHex] = useState(COLOR_SWATCHES[0].hex);
  const [brandMarks, setBrandMarks] = useState("");
  const [condition, setCondition] = useState<string>(ITEM_CONDITIONS[1]);
  const [campusZone, setCampusZone] = useState<string>("Library");
  const [locationDetail, setLocationDetail] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number }>(() =>
    getZoneCoordinates("Library")
  );
  const [eventTime, setEventTime] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [description, setDescription] = useState("");
  const [verificationQuestion, setVerificationQuestion] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [taggedIncharge, setTaggedIncharge] = useState(true);
  const [inchargeName, setInchargeName] = useState("Campus Incharge Desk");
  const [handoverStatus, setHandoverStatus] = useState<
    "with_finder" | "submitted_desk"
  >("with_finder");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (isPreviewMode) {
      setImageUrl(URL.createObjectURL(file));
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to upload image.");
      }
      setImageUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter an item title.");
      return;
    }

    if (isPreviewMode) {
      const nowIso = new Date().toISOString();
      const previewItem: CampusItem = {
        id: `preview-item-${Date.now()}`,
        type,
        status: "active",
        title: title.trim(),
        description: description.trim(),
        category,
        color_name: colorName,
        color_hex: colorHex,
        brand_marks: brandMarks.trim(),
        condition: type === "found" ? condition : "N/A",
        campus_zone: campusZone,
        location_detail: locationDetail.trim(),
        lat: pin.lat,
        lng: pin.lng,
        event_time: new Date(eventTime).toISOString(),
        image_url: imageUrl,
        is_urgent: isUrgent,
        tagged_incharge: type === "found" ? taggedIncharge : false,
        incharge_name:
          type === "found" && taggedIncharge ? inchargeName : null,
        handover_status: type === "found" ? handoverStatus : "n_a",
        verification_question: verificationQuestion.trim(),
        reporter_id: currentUserId,
        reporter_name: currentUserName,
        reporter_student_id: currentStudentId,
        matched_item_id: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      onCreated(previewItem);
      onClose();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: title.trim(),
          description: description.trim(),
          category,
          color_name: colorName,
          color_hex: colorHex,
          brand_marks: brandMarks.trim(),
          condition: type === "found" ? condition : "N/A",
          campus_zone: campusZone,
          location_detail: locationDetail.trim(),
          lat: pin.lat,
          lng: pin.lng,
          event_time: new Date(eventTime).toISOString(),
          image_url: imageUrl,
          is_urgent: isUrgent,
          tagged_incharge: type === "found" ? taggedIncharge : false,
          incharge_name:
            type === "found" && taggedIncharge ? inchargeName : null,
          handover_status: type === "found" ? handoverStatus : "n_a",
          verification_question: verificationQuestion.trim(),
        }),
      });
      const data = (await res.json()) as { item?: CampusItem; error?: string };
      if (!res.ok || !data.item) {
        throw new Error(data.error || "Failed to submit report.");
      }
      onCreated(data.item);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl my-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className={`w-2.5 h-8 rounded-full ${
                type === "lost" ? "bg-rose-500" : "bg-emerald-500"
              }`}
            />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {type === "lost" ? "Report a Lost Item" : "Report a Found Item"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pin exact campus coordinates & color details for smart auto-matching.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
        >
          {/* Lost / Found Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setType("lost")}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                type === "lost"
                  ? "bg-rose-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Lost Item Report
            </button>
            <button
              type="button"
              onClick={() => setType("found")}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                type === "found"
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Found Item Report
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Item Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === "lost"
                    ? "e.g., Silver AirPods Pro Case"
                    : "e.g., Blue Casio Watch"
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Color Selector (Visual Swatches + Name) */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              Primary Color (Visual Swatch + Name) *
            </label>
            <ColorSwatchPicker
              selectedColor={colorName}
              compact
              onSelect={(swatch) => {
                if (swatch) {
                  setColorName(swatch.name);
                  setColorHex(swatch.hex);
                }
              }}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Brand / Unique Marks
              </label>
              <input
                type="text"
                value={brandMarks}
                onChange={(e) => setBrandMarks(e.target.value)}
                placeholder="Stickers, engraving, serial suffix..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            {type === "found" ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Item Condition
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
                >
                  {ITEM_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Date & Time Lost
                </label>
                <input
                  type="datetime-local"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            )}
          </div>

          {/* Campus Zone & Map Pin Picker */}
          <div className="space-y-2.5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Campus Place / Zone *
                </label>
                <select
                  value={campusZone}
                  onChange={(e) => {
                    setCampusZone(e.target.value);
                    setPin(getZoneCoordinates(e.target.value));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
                >
                  {CAMPUS_ZONES.map((z) => (
                    <option key={z.name} value={z.name}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Exact Room / Spot Detail
                </label>
                <input
                  type="text"
                  value={locationDetail}
                  onChange={(e) => setLocationDetail(e.target.value)}
                  placeholder="e.g., Reading Room Desk 14"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  Click anywhere on the campus map to drop exact pin
                </span>
                <span className="font-mono text-[11px]">
                  {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
                </span>
              </div>
              <CampusMap
                items={[]}
                mode="picker"
                selectedPin={pin}
                onSelectPin={({ lat, lng, zone }) => {
                  setPin({ lat, lng });
                  setCampusZone(zone);
                }}
                heightClass="h-[210px]"
              />
            </div>
          </div>

          {/* Found Item @Incharge Tagging & Handover Status */}
          {type === "found" && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AtSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Tag @Incharge Immediately
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Notifies the Campus Incharge & qualifies for bonus Finder Points upon handover.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={taggedIncharge}
                  onChange={(e) => setTaggedIncharge(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 cursor-pointer"
                />
              </div>

              {taggedIncharge && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      @Incharge Coordinator
                    </label>
                    <select
                      value={inchargeName}
                      onChange={(e) => setInchargeName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-500/30 bg-white dark:bg-slate-950 text-xs outline-none"
                    >
                      <option value="Dr. Meera Nair (Main Desk)">
                        @Dr. Meera Nair (Main Desk)
                      </option>
                      <option value="Campus Security Incharge">
                        @Campus Security Incharge
                      </option>
                      <option value="Hostel & Student Affairs Desk">
                        @Hostel & Student Affairs Desk
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Current Handover Status
                    </label>
                    <select
                      value={handoverStatus}
                      onChange={(e) =>
                        setHandoverStatus(
                          e.target.value as "with_finder" | "submitted_desk"
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-emerald-500/30 bg-white dark:bg-slate-950 text-xs outline-none"
                    >
                      <option value="with_finder">With Finder</option>
                      <option value="submitted_desk">
                        Submitted to Incharge Desk
                      </option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Additional context to help identify..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Verification Prompt (for Claimants)
              </label>
              <textarea
                rows={2}
                value={verificationQuestion}
                onChange={(e) => setVerificationQuestion(e.target.value)}
                placeholder="e.g., What wallpaper or inside pocket item?"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Image Upload & Urgent Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
              ) : (
                <ImagePlus className="w-4 h-4 text-indigo-500" />
              )}
              {uploading
                ? "Uploading..."
                : imageUrl
                  ? "Change Item Photo"
                  : "Upload Item Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              Urgent / High-Value Item (ID, Laptop, Keys)
            </label>
          </div>

          {imageUrl && (
            <div className="relative w-32 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Item preview"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white shadow-lg transition disabled:opacity-60 cursor-pointer ${
                type === "lost"
                  ? "bg-rose-600 hover:bg-rose-500 shadow-rose-500/20"
                  : "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting
                ? "Submitting..."
                : type === "lost"
                  ? "Publish Lost Report"
                  : "Publish Found Report"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
