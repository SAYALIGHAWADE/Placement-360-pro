
export const sendInvitationEmail = async ({
    email,
    name,
    activationUrl
}) => {
    try {
        const apiKey = process.env.BREVO_API_KEY;

        if (!apiKey) {
            throw new Error("BREVO_API_KEY is missing.");
        }

        const response = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",
                headers: {
                    "api-key": apiKey,
                    "Content-Type": "application/json",
                    "accept": "application/json"
                },
                body: JSON.stringify({
                    sender: {
                        name: "Placement-360",
                        email: "chittelokesh647@gmail.com"
                    },
                    to: [
                        {
                            email,
                            name
                        }
                    ],
                    subject: "Welcome to Placement-360 - Activate Your Account",
                    htmlContent: `
                        <div style="font-family:Arial,sans-serif;padding:20px">
                            <h2>Welcome to Placement-360!</h2>
                            <p>Hello ${name},</p>
                            <p>Your Placement-360 account is ready.</p>
                            <p>Click below to create your password:</p>
                            <a href="${activationUrl}"
                               style="display:inline-block;padding:12px 20px;
                               background:#2563eb;color:white;
                               text-decoration:none;border-radius:6px;">
                                Create Your Password
                            </a>
                            <p>This link expires after 24 hours and can only be used once.</p>
                            <p>Regards,<br>Placement-360 Team</p>
                        </div>
                    `
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            console.error("Brevo API error:", result);
            throw new Error(
                result.message || "Invitation email failed."
            );
        }

        console.log("Brevo invitation sent:", result.messageId);

    } catch (error) {
        console.error("Invitation email error:", error);
        throw error;
    }
};


// Send transactional emails through Brevo.
const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);

const sendBrevoEmail = async ({ email, name, subject, htmlContent }) => {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) throw new Error("BREVO_API_KEY is missing.");

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "api-key": apiKey,
            "Content-Type": "application/json",
            accept: "application/json"
        },
        body: JSON.stringify({
            sender: { name: "Placement-360", email: "chittelokesh647@gmail.com" },
            to: [{ email, name }],
            subject,
            htmlContent
        })
    });

    const result = await response.json();
    if (!response.ok) {
        console.error("Brevo email error:", result);
        throw new Error(result.message || "Email delivery failed.");
    }
    console.log("Brevo email sent:", result.messageId);
};

export const sendAccountReactivationEmail = async ({ email, name, resetUrl }) => {
    const safeName = escapeHtml(name);
    await sendBrevoEmail({
        email,
        name,
        subject: "Your Placement-360 Account Has Been Reactivated",
        htmlContent: `
            <div style="font-family:Arial,sans-serif;padding:20px;color:#172033">
                <h2>Your account is active again</h2>
                <p>Hello ${safeName},</p>
                <p>Your Placement-360 account has been reactivated by the placement office.</p>
                <p>You can sign in with your existing password. If you have forgotten it, use the secure link below to create a new one.</p>
                <p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">Reset my password</a></p>
                <p>This password-reset link expires in 30 minutes and can only be used once.</p>
                <p>If you did not expect this change, please contact your placement office.</p>
                <p>Regards,<br>Placement-360 Team</p>
            </div>
        `
    });
};

export const sendPasswordResetEmail = async ({ email, name, resetUrl }) => {
    const safeName = escapeHtml(name);
    await sendBrevoEmail({
        email,
        name,
        subject: "Reset your Placement-360 password",
        htmlContent: `
            <div style="font-family:Arial,sans-serif;padding:20px;color:#172033">
                <h2>Password reset requested</h2>
                <p>Hello ${safeName},</p>
                <p>We received a request to reset your Placement-360 password.</p>
                <p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">Reset password</a></p>
                <p>This link expires in 30 minutes and can only be used once. If you did not request this, you can safely ignore this email.</p>
                <p>Regards,<br>Placement-360 Team</p>
            </div>
        `
    });
};

export const sendPlacementDriveAnnouncementEmail = async ({
    email, name, companyName, jobRole, location, applicationDeadline, driveDate, audience, departments = []
}) => {
    const safeName = escapeHtml(name || "there");
    const safeCompany = escapeHtml(companyName || "Recruiting company");
    const safeRole = escapeHtml(jobRole || "Multiple positions");
    const safeLocation = escapeHtml(location || "To be announced");
    const safeDepartments = departments.map(escapeHtml).join(", ");
    const deadlineText = applicationDeadline ? new Date(applicationDeadline).toLocaleDateString("en-IN") : "Please check the portal";
    const driveDateText = driveDate ? new Date(driveDate).toLocaleDateString("en-IN") : "To be announced";
    const facultyCopy = audience === "faculty";
    const portalUrl = (process.env.FRONTEND_URL || "https://placement-360.vercel.app").replace(/\/+$/, "");
    const subject = "Placement drive announced: " + (companyName || "New opportunity");
    await sendBrevoEmail({
        email, name, subject,
        htmlContent: `
            <div style="margin:0;padding:28px 12px;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#172033">
              <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e5e9f2;border-radius:14px;overflow:hidden">
                <div style="padding:26px 30px;background:#243b80;color:#ffffff">
                  <p style="margin:0 0 8px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#dbe5ff">Placement-360 | Career opportunity</p>
                  <h1 style="margin:0;font-size:25px;line-height:1.3">A new placement drive is open</h1>
                </div>
                <div style="padding:28px 30px">
                  <p style="font-size:16px">Hello ${safeName},</p>
                  ${facultyCopy
                    ? '<p>A new placement drive has been announced. Please review the opportunity and share it with final-year students in your assigned department(s): <strong>' + safeDepartments + '</strong>.</p>'
                    : '<p>A new placement opportunity has been announced. Review the details below and sign in to check the roles and your eligibility.</p>'}
                  <div style="margin:22px 0;padding:20px;background:#f5f7ff;border:1px solid #e0e7ff;border-radius:10px">
                    <h2 style="margin:0 0 16px;font-size:22px;color:#243b80">${safeCompany}</h2>
                    <p style="margin:9px 0"><strong>Role / Opportunity:</strong> ${safeRole}</p>
                    <p style="margin:9px 0"><strong>Location:</strong> ${safeLocation}</p>
                    <p style="margin:9px 0"><strong>Application deadline:</strong> ${escapeHtml(deadlineText)}</p>
                    <p style="margin:9px 0"><strong>Drive date:</strong> ${escapeHtml(driveDateText)}</p>
                  </div>
                  <p>Open Placement-360 to view the complete drive announcement, position details and application instructions.</p>
                  <p style="margin:26px 0">
                    <a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:13px 22px;background:#354fc5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold">View placement drive</a>
                  </p>
                  <p style="font-size:13px;color:#667085">This is a placement announcement only. It does not change your account status, password or placement eligibility.</p>
                  <p style="margin-top:24px">Regards,<br><strong>Placement-360 Team</strong></p>
                </div>
              </div>
            </div>
        `
    });
};