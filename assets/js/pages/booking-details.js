/* =========================================================
   SIR KONG RIDES — ADMIN BOOKING DETAILS
   Uses canonical booking/payment records from the backend.
   Existing HTML IDs are preserved.
========================================================= */

const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const element = $("bookingDetailsAlert");
    if (!element) return;
    element.textContent = message;
    element.dataset.type = type;
    element.hidden = false;
}

function hideAlert() {
    const element = $("bookingDetailsAlert");
    if (element) {
        element.hidden = true;
        element.textContent = "";
    }
}

function setLoading(value) {
    const element = $("bookingDetailsLoading");
    if (element) element.hidden = !value;
}

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
}

function asDate(value) {
    if (value === null || value === undefined || value === "") return null;
    let date;
    if (typeof value === "number" || (typeof value === "string" && /^\d{10,13}$/.test(value))) {
        const numeric = Number(value);
        date = new Date(numeric < 1e12 ? numeric * 1000 : numeric);
    } else {
        date = new Date(value);
    }
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
    const date = asDate(value);
    if (!date) return "—";
    return new Intl.DateTimeFormat("en-UG", {
        dateStyle: "medium", timeStyle: "short"
    }).format(date);
}

function formatMoney(minor, currency = "UGX") {
    if (minor === null || minor === undefined || minor === "") return "—";
    const amount = Number(minor);
    if (!Number.isFinite(amount)) return "—";
    try {
        return new Intl.NumberFormat("en-UG", {
            style: "currency", currency, maximumFractionDigits: 0
        }).format(amount / 100);
    } catch {
        return `${currency} ${Math.round(amount / 100).toLocaleString("en-UG")}`;
    }
}

function addTextRow(container, label, value) {
    const row = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    row.append(strong, document.createTextNode(value ?? "—"));
    container.appendChild(row);
}

async function initializeBookingDetails() {
    const bookingId = new URLSearchParams(window.location.search).get("id");
    if (!bookingId) {
        showAlert("A booking ID is required.", "error");
        return;
    }

    const API = window.AdminAPI;
    if (!API?.request) {
        showAlert("Admin API client is unavailable.", "error");
        return;
    }

    let booking = null;
    let payments = [];

    async function loadBooking() {
        setLoading(true);
        hideAlert();
        try {
            const [bookingResult, paymentResult] = await Promise.allSettled([
                API.request(`/admin/bookings/${encodeURIComponent(bookingId)}`),
                API.request(`/admin/bookings/${encodeURIComponent(bookingId)}/payments`, {
                    params: { limit: 50 }
                })
            ]);

            if (bookingResult.status === "rejected") throw bookingResult.reason;
            booking = bookingResult.value?.data;
            if (!booking) throw new Error("Booking information was not returned.");

            if (paymentResult.status === "fulfilled") {
                payments = Array.isArray(paymentResult.value?.data?.payments)
                    ? paymentResult.value.data.payments
                    : [];
            } else {
                payments = [];
                console.warn("Booking payment information could not be loaded:", paymentResult.reason);
            }

            renderBooking(booking);
            renderPayments(payments, booking);
            updateActionAvailability(booking);

            if (paymentResult.status === "rejected") {
                showAlert("Booking details loaded, but payment information could not be retrieved. Check the staff role permissions.", "warning");
            }
        } catch (error) {
            console.error("Booking details loading error:", error);
            showAlert(error.message || "Unable to load booking.", "error");
        } finally {
            setLoading(false);
        }
    }

    function renderBooking(item) {
        const price = item.priceSnapshot || {};
        const vehicle = item.vehicleSnapshot || {};
        const driver = item.driverDetails || {};
        const currency = item.currency || price.currency || "UGX";
        const images = Array.isArray(vehicle.images) ? vehicle.images : [];

        setText("bookingReference", `Booking reference: ${item.bookingReference || "—"}`);
        setText("bookingId", item.bookingId || bookingId);
        setText("bookingStatus", item.status);
        setText("bookingCreatedAt", formatDate(item.createdAt));
        setText("bookingPickupDate", formatDate(item.pickupAt));
        setText("bookingReturnDate", formatDate(item.returnAt));
        setText("bookingPickupLocation", item.pickupLocation);
        setText("bookingReturnLocation", item.returnLocation);

        const customerFullName = driver.fullName ||
            [driver.firstName, driver.lastName].filter(Boolean).join(" ") ||
            item.customerName || item.uid;
        setText("bookingCustomerName", customerFullName);
        setText("bookingCustomerEmail", driver.email || item.customerEmail);
        setText("bookingCustomerPhone", driver.phone || driver.phoneNumber || item.customerPhone);

        setText("bookingVehicleName", vehicle.displayName || [vehicle.brand, vehicle.model].filter(Boolean).join(" "));
        setText("bookingVehicleRegistration", item.vehicleRegistration || vehicle.registrationNumber || vehicle.registration);
        setText("bookingVehicleCategory", item.vehicleCategory || vehicle.categoryName || vehicle.category);

        const image = $("bookingVehicleImage");
        const imageUrl = item.vehicleImage || images[0]?.url || images[0] || null;
        if (image) {
            if (typeof imageUrl === "string" && /^https?:\/\//i.test(imageUrl)) {
                image.src = imageUrl;
                image.hidden = false;
            } else {
                image.removeAttribute("src");
                image.hidden = true;
            }
        }

        const baseSubtotal = price.baseSubtotalMinor ?? price.subtotalMinor ?? null;
        const tax = Number(price.taxMinor || 0);
        const serviceFee = Number(price.serviceFeeMinor || 0);
        const extras = Array.isArray(item.extras) ? item.extras : [];
        const extraCharges = (Array.isArray(item.charges) ? item.charges : [])
            .filter((charge) => !["vehicle_daily_rate", "rental_duration_discount", "tax", "service_fee"].includes(charge.code))
            .reduce((sum, charge) => sum + Number(charge.amountMinor || charge.totalMinor || 0), 0);
        const additionalFees = tax + serviceFee + extraCharges;
        const discount = price.discountMinor ?? 0;
        const total = price.totalMinor ?? null;
        const paid = payments.reduce((sum, payment) => {
            if (["successful", "completed", "succeeded"].includes(String(payment.status || "").toLowerCase())) {
                return sum + Number(payment.amountMinor || 0);
            }
            return sum;
        }, 0);
        const refunded = payments.reduce((sum, payment) => {
            const refunds = payment.refunds && typeof payment.refunds === "object" ? Object.values(payment.refunds) : [];
            return sum + refunds.reduce((amount, refund) => {
                return ["successful", "completed"].includes(String(refund.status || "").toLowerCase())
                    ? amount + Number(refund.amountMinor || 0) : amount;
            }, 0);
        }, 0);
        const netPaid = Math.max(0, paid - refunded);
        const balance = total === null ? null : Math.max(0, Number(total) - netPaid);

        setText("bookingRentalAmount", formatMoney(baseSubtotal, currency));
        setText("bookingAdditionalFees", formatMoney(additionalFees, currency));
        setText("bookingSecurityDeposit", formatMoney(price.depositMinor ?? price.securityDepositMinor ?? 0, currency));
        setText("bookingDiscount", formatMoney(discount, currency));
        setText("bookingTotalAmount", formatMoney(total, currency));
        setText("bookingPaidAmount", formatMoney(netPaid, currency));
        setText("bookingOutstandingBalance", formatMoney(balance, currency));

        renderHistory(item);
        setLink("viewBookingCustomerButton", item.uid ? `customer-details.html?id=${encodeURIComponent(item.uid)}` : null);
        setLink("viewBookingVehicleButton", item.vehicleId ? `vehicle-form.html?id=${encodeURIComponent(item.vehicleId)}` : null);
    }

    function setLink(id, href) {
        const link = $(id);
        if (!link) return;
        if (href) {
            link.href = href;
            link.hidden = false;
        } else {
            link.removeAttribute("href");
            link.hidden = true;
        }
    }

    function renderPayments(rows, item) {
        const container = $("bookingPaymentDetails");
        if (!container) return;
        container.replaceChildren();

        if (!rows.length) {
            addTextRow(container, "Payment", item.paymentStatus || "No payment records found");
            return;
        }

        rows.forEach((payment) => {
            const section = document.createElement("div");
            section.className = "booking-payment-record";
            addTextRow(section, "Payment ID", payment.paymentId);
            addTextRow(section, "Provider reference", payment.providerReference);
            addTextRow(section, "Provider", payment.provider);
            addTextRow(section, "Method", payment.paymentMethod);
            addTextRow(section, "Amount", formatMoney(payment.amountMinor, payment.currency || item.currency || "UGX"));
            addTextRow(section, "Status", payment.status);
            addTextRow(section, "Initiated", formatDate(payment.audit?.initiatedAt));
            addTextRow(section, "Completed", formatDate(payment.audit?.completedAt));
            container.appendChild(section);
        });
    }

    function renderHistory(item) {
        const container = $("bookingStatusHistory");
        if (!container) return;
        container.replaceChildren();

        let history = Array.isArray(item.statusHistory) ? item.statusHistory : [];
        if (!history.length && item.createdAt) {
            history = [{
                status: item.status || "pending",
                reason: "Booking created",
                createdAt: item.createdAt
            }];
        }

        if (!history.length) {
            addTextRow(container, "History", "No status history has been recorded.");
            return;
        }

        history.forEach((entry) => {
            const row = document.createElement("div");
            row.className = "booking-history-entry";
            const transition = entry.fromStatus
                ? `${entry.fromStatus} → ${entry.toStatus || entry.status || "—"}`
                : (entry.status || entry.toStatus || "Status update");
            addTextRow(row, "Status", transition);
            if (entry.reason) addTextRow(row, "Reason", entry.reason);
            addTextRow(row, "Date", formatDate(entry.createdAt || entry.timestamp));
            if (entry.staffUid || entry.actorUid) addTextRow(row, "Updated by", entry.staffUid || entry.actorUid);
            container.appendChild(row);
        });
    }

    function updateActionAvailability(item) {
        const status = String(item.status || "").toLowerCase();
        const paymentStatus = String(item.paymentStatus || "").toLowerCase();
        const approve = $("approveBookingButton");
        const confirm = $("confirmBookingButton");
        const reject = $("rejectBookingButton");
        const cancel = $("cancelBookingButton");

        // "approved" is not a supported backend booking status.
        if (approve) {
            approve.disabled = true;
            approve.title = "Approval is not a supported booking status. Use Confirm Booking after payment is verified.";
        }
        if (confirm) confirm.disabled = paymentStatus !== "paid" || status !== "pending" && status !== "awaiting_payment";
        if (reject) reject.disabled = !["draft", "pending", "awaiting_payment"].includes(status);
        if (cancel) cancel.disabled = !["draft", "pending", "awaiting_payment"].includes(status);
    }

    async function updateStatus(status) {
        if (!booking) return;
        const reason = $("bookingActionReason")?.value?.trim();
        if (!reason) {
            showAlert("Please provide a reason for this action.", "warning");
            return;
        }

        const button = document.querySelector(`[data-booking-action="${status}"]`) || ({
            confirmed: $("confirmBookingButton"),
            rejected: $("rejectBookingButton"),
            cancelled: $("cancelBookingButton")
        })[status];
        if (button?.disabled) return;
        if (button) button.disabled = true;

        try {
            const result = await API.request(`/admin/bookings/${encodeURIComponent(bookingId)}/status`, {
                method: "PATCH",
                body: { status, reason }
            });
            if (result?.success === false) throw new Error(result.message || "Booking update failed.");
            showAlert("Booking status updated successfully.", "success");
            await loadBooking();
        } catch (error) {
            showAlert(error.message || "Unable to update booking.", "error");
        } finally {
            if (button) button.disabled = false;
            if (booking) updateActionAvailability(booking);
        }
    }

    $("backToBookingsButton")?.addEventListener("click", (event) => {
        // The existing element is an anchor; allow its normal navigation.
        if (!event.currentTarget.getAttribute("href")) window.location.href = "bookings.html";
    });

    $("approveBookingButton")?.addEventListener("click", () => {
        showAlert("The backend does not support an 'approved' status. Use Confirm Booking once payment has been verified.", "warning");
    });
    $("confirmBookingButton")?.addEventListener("click", () => updateStatus("confirmed"));
    $("rejectBookingButton")?.addEventListener("click", () => updateStatus("rejected"));
    $("cancelBookingButton")?.addEventListener("click", () => updateStatus("cancelled"));

    $("viewBookingCustomerButton")?.addEventListener("click", (event) => {
        if (!booking?.uid) {
            event.preventDefault();
            showAlert("Customer identifier is unavailable.", "warning");
        }
    });
    $("viewBookingVehicleButton")?.addEventListener("click", (event) => {
        if (!booking?.vehicleId) {
            event.preventDefault();
            showAlert("Vehicle identifier is unavailable.", "warning");
        }
    });

    await loadBooking();
}

export default initializeBookingDetails;
export { initializeBookingDetails };
