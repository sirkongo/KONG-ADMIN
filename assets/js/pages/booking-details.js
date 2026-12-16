
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("bookingDetailsAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function setLoading(value) {
    const el = $("bookingDetailsLoading");
    if (el) el.hidden = !value;
}

function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value ?? "—";
}

async function initializeBookingDetails() {
    const bookingId = new URLSearchParams(location.search).get("id");

    if (!bookingId) {
        showAlert("A booking ID is required.", "error");
        return;
    }

    const API = window.AdminAPI;

    if (!API?.request) {
        showAlert("Admin API client is unavailable.", "error");
        return;
    }

    let booking;

    async function loadBooking() {
        setLoading(true);

        try {
            const result = await API.request(
                `/admin/bookings/${encodeURIComponent(bookingId)}`
            );

            booking = result?.data;

            if (!booking) {
                throw new Error("Booking information was not returned.");
            }

            renderBooking(booking);
        } catch (error) {
            showAlert(error.message || "Unable to load booking.", "error");
        } finally {
            setLoading(false);
        }
    }

    function renderBooking(item) {
        setText("bookingReference",
            item.reference || item.bookingReference || item.id);

        setText("bookingId", item.id || item.bookingId);
        setText("bookingStatus", item.status);
        setText("bookingCreatedAt", item.createdAt);
        setText("bookingPickupDate", item.pickupDate);
        setText("bookingReturnDate", item.returnDate);
        setText("bookingPickupLocation", item.pickupLocation);
        setText("bookingReturnLocation", item.returnLocation);

        setText("bookingCustomerName",
            item.customerName || item.customer?.name);

        setText("bookingCustomerEmail",
            item.customerEmail || item.customer?.email);

        setText("bookingCustomerPhone",
            item.customerPhone || item.customer?.phone);

        setText("bookingVehicleName",
            item.vehicleName || item.vehicle?.name);

        setText("bookingVehicleRegistration",
            item.vehicleRegistration || item.vehicle?.registration);

        setText("bookingVehicleCategory",
            item.vehicleCategory || item.vehicle?.category);

        setText("bookingRentalAmount", item.rentalAmount);
        setText("bookingAdditionalFees", item.additionalFees);
        setText("bookingSecurityDeposit", item.securityDeposit);
        setText("bookingDiscount", item.discount);
        setText("bookingTotalAmount", item.totalAmount);
        setText("bookingPaidAmount", item.paidAmount);
        setText("bookingOutstandingBalance", item.outstandingBalance);

        const image = $("bookingVehicleImage");

        if (image && item.vehicleImage) {
            image.src = item.vehicleImage;
        }

        const history = $("bookingStatusHistory");

        if (history) {
            history.replaceChildren();

            (item.statusHistory || []).forEach((entry) => {
                const row = document.createElement("p");
                row.textContent =
                    `${entry.status || "Status"} — ${entry.createdAt || entry.timestamp || ""}`;
                history.appendChild(row);
            });
        }
    }

    async function updateStatus(status) {
        const reason = $("bookingActionReason")?.value.trim();

        if (!reason) {
            showAlert("Please provide a reason for this action.", "warning");
            return;
        }

        const button = document.querySelector(
            `[data-booking-action="${status}"]`
        );

        if (button) button.disabled = true;

        try {
            await API.request(
                `/admin/bookings/${encodeURIComponent(bookingId)}/status`,
                {
                    method: "PATCH",
                    body: { status, reason }
                }
            );

            showAlert("Booking status updated successfully.", "success");
            await loadBooking();
        } catch (error) {
            showAlert(error.message || "Unable to update booking.", "error");
        } finally {
            if (button) button.disabled = false;
        }
    }

    $("backToBookingsButton")?.addEventListener("click", () => {
        location.href = "bookings.html";
    });

    $("approveBookingButton")?.addEventListener("click",
        () => updateStatus("approved"));

    $("confirmBookingButton")?.addEventListener("click",
        () => updateStatus("confirmed"));

    $("rejectBookingButton")?.addEventListener("click",
        () => updateStatus("rejected"));

    $("cancelBookingButton")?.addEventListener("click",
        () => updateStatus("cancelled"));

    $("viewBookingCustomerButton")?.addEventListener("click", () => {
        const uid = booking?.uid || booking?.customerUid;

        if (uid) {
            location.href =
                `customer-details.html?id=${encodeURIComponent(uid)}`;
        } else {
            showAlert("Customer identifier is unavailable.", "warning");
        }
    });

    $("viewBookingVehicleButton")?.addEventListener("click", () => {
        const id = booking?.vehicleId || booking?.vehicle?.id;

        if (id) {
            location.href =
                `vehicle-form.html?id=${encodeURIComponent(id)}`;
        }
    });

    await loadBooking();
}

export default initializeBookingDetails;
export { initializeBookingDetails };
