import { jsPDF } from "jspdf";
import { Certificate } from "@/types/campusfind";

export function downloadCertificatePdf(cert: Certificate, campusName: string) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Background paper
  doc.setFillColor(249, 250, 252);
  doc.rect(0, 0, width, height, "F");

  // Outer navy border
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(4);
  doc.rect(24, 24, width - 48, height - 48);

  // Inner gold accent border
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(1.5);
  doc.rect(34, 34, width - 68, height - 68);

  // Top header ribbon
  doc.setFillColor(15, 23, 42);
  doc.rect(34, 34, width - 68, 74, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(campusName.toUpperCase(), width / 2, 62, { align: "center" });

  doc.setTextColor(251, 191, 36);
  doc.setFontSize(10);
  doc.text("CAMPUSFIND  •  INTEGRITY & COMMUNITY APPRECIATION", width / 2, 84, {
    align: "center",
  });

  // Certificate title
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  doc.text("CERTIFICATE OF APPRECIATION", width / 2, 162, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text("THIS HONOR IS PROUDLY PRESENTED TO", width / 2, 196, {
    align: "center",
  });

  // Student Name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(32);
  doc.setTextColor(30, 41, 59);
  doc.text(cert.user_name, width / 2, 244, { align: "center" });

  // Student ID & Reputation Pill
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(79, 70, 229);
  doc.text(
    `STUDENT ID: ${cert.student_id}   •   REPUTATION: ${cert.reputation_level.toUpperCase()}`,
    width / 2,
    274,
    { align: "center" }
  );

  // Divider line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.line(180, 294, width - 180, 294);

  // Body statement
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(51, 65, 85);
  const statement = `For exemplary honesty, campus stewardship, and surpassing the ${cert.milestone_points} Finder Points milestone (${cert.points_at_issue} total verified points) by returning lost belongings to fellow students and the Campus Incharge Desk.`;
  const wrapped = doc.splitTextToSize(statement, width - 220);
  doc.text(wrapped, width / 2, 330, { align: "center", lineHeightFactor: 1.5 });

  // Milestone Seal (Right-center graphic)
  const sealX = width / 2;
  const sealY = 435;
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(2);
  doc.circle(sealX, sealY, 44, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(180, 83, 9);
  doc.text(`${cert.milestone_points}`, sealX, sealY - 2, { align: "center" });
  doc.setFontSize(8);
  doc.text("POINTS", sealX, sealY + 12, { align: "center" });
  doc.text("MILESTONE", sealX, sealY + 23, { align: "center" });

  // Bottom Left: Issue Date & Verification ID
  const issuedStr = new Date(cert.issued_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(issuedStr, 90, 480);
  doc.setDrawColor(148, 163, 184);
  doc.line(90, 488, 260, 488);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("DATE ISSUED", 90, 502);
  doc.text(`VERIFICATION ID: ${cert.verification_code}`, 90, 520);

  // Bottom Right: Incharge Digital Seal & Signature
  doc.setFont("times", "italic");
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text(cert.incharge_signer, width - 90, 478, { align: "right" });
  doc.setDrawColor(148, 163, 184);
  doc.line(width - 280, 488, width - 90, 488);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("CAMPUS INCHARGE • DIGITAL SEAL", width - 90, 502, {
    align: "right",
  });
  doc.text("VERIFIED BY CAMPUSFIND REGISTRY", width - 90, 520, {
    align: "right",
  });

  doc.save(`CampusFind-Certificate-${cert.student_id}-${cert.milestone_points}pts.pdf`);
}
