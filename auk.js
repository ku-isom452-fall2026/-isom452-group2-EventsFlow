// Simple browser-only interactions for the AUK EventFlow prototype.
document.addEventListener("DOMContentLoaded", function () {
    const data = window.AUK_DATA;
    const storageKeys = {
        user: "aukEventFlowUser",
        users: "aukEventFlowUsers",
        events: "aukEventFlowEvents",
        bookings: "aukEventFlowBookings"
    };
    let eventPendingDelete = null;

    function readList(key, fallback) {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    }

    function getUsers() {
        return data.users.concat(readList(storageKeys.users, []));
    }

    function getEvents() {
        return readList(storageKeys.events, data.events);
    }

    function getBookings() {
        return readList(storageKeys.bookings, data.bookings);
    }

    function getUser() {
        const saved = localStorage.getItem(storageKeys.user);
        return saved ? JSON.parse(saved) : null;
    }

    function showMessage(element, message, type) {
        if (!element) {
            return;
        }
        element.className = "alert alert-" + type + " d-flex align-items-center gap-2";
        element.setAttribute("role", type === "danger" ? "alert" : "status");
        const icon = document.createElement("i");
        icon.className = type === "success" ? "bi bi-check-circle-fill" : "bi bi-exclamation-circle-fill";
        icon.setAttribute("aria-hidden", "true");
        const text = document.createElement("span");
        text.textContent = message;
        element.replaceChildren(icon, text);
        element.hidden = false;
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[character];
        });
    }

    function cancelBooking(user, eventId) {
        const events = getEvents();
        const bookings = getBookings();
        const cancelled = bookings.find(function (booking) {
            return booking.userId === user.id && booking.eventId === eventId;
        });
        const remaining = bookings.filter(function (booking) {
            return !(booking.userId === user.id && booking.eventId === eventId);
        });
        const event = events.find(function (item) { return item.id === eventId; });

        let promoted = false;
        if (cancelled && cancelled.status === "confirmed" && event) {
            const waiting = remaining.filter(function (booking) {
                return booking.eventId === eventId && booking.status === "waitlist";
            }).sort(function (first, second) {
                return first.position - second.position;
            });
            if (waiting.length) {
                promoted = true;
                waiting[0].status = "confirmed";
                waiting[0].seat = cancelled.seat;
                waiting[0].position = null;
                waiting.slice(1).forEach(function (booking, index) {
                    booking.position = index + 1;
                });
            } else {
                event.booked = Math.max(0, event.booked - 1);
            }
        }

        localStorage.setItem(storageKeys.bookings, JSON.stringify(remaining));
        localStorage.setItem(storageKeys.events, JSON.stringify(events));
        return promoted;
    }

    function updateNavigation() {
        const user = getUser();

        document.querySelectorAll("[data-nav]").forEach(function (item) {
            const navType = item.dataset.nav;
            let visible = true;
            if (navType === "signin" || navType === "signup") {
                visible = !user;
            } else if (navType === "signout") {
                visible = Boolean(user);
            } else if (navType === "bookings") {
                visible = Boolean(user && ["student", "admin"].includes(user.role));
            } else if (navType === "admin") {
                visible = Boolean(user && user.role === "admin");
            }

            item.hidden = !visible;
        });

        const welcomeName = document.querySelector("#welcomeName");
        const welcomeRole = document.querySelector("#welcomeRole");
        if (welcomeName && user) {
            welcomeName.textContent = "Welcome, " + user.name + "!";
        }
        if (welcomeRole && user) {
            welcomeRole.textContent = user.role === "admin" ? "Coordinator" : "Student";
        }
        const demoAccountInfo = document.querySelector("#demoAccountInfo");
        if (demoAccountInfo) {
            demoAccountInfo.textContent = "Demo student: " + data.users[0].email + " / " + data.users[0].password +
                ". Demo admin: " + data.users[1].email + " / " + data.users[1].password + ".";
        }
    }

    function requireRole(roles) {
        const user = getUser();
        const allowedRoles = Array.isArray(roles) ? roles : [roles];
        if (!user || !allowedRoles.includes(user.role)) {
            window.location.replace("login.html");
            return false;
        }
        return true;
    }

    function renderEvents() {
        const container = document.querySelector("#eventsGrid");
        if (!container) {
            return;
        }

        const events = getEvents();
        const search = document.querySelector("#eventSearch");
        const category = document.querySelector("#categoryFilter");
        const venue = document.querySelector("#venueFilter");
        const emptyMessage = document.querySelector("#noEventsMessage");

        function applyFilters() {
            const query = search.value.trim().toLowerCase();
            const selectedCategory = category.value;
            const selectedVenue = venue.value.toLowerCase();
            const filtered = events.filter(function (event) {
                const matchesText = (event.title + " " + event.venue + " " + event.categoryLabel)
                    .toLowerCase().includes(query);
                const matchesCategory = selectedCategory === "all" || event.category === selectedCategory;
                const matchesVenue = selectedVenue === "all" || event.venue.toLowerCase() === selectedVenue;
                return matchesText && matchesCategory && matchesVenue;
            });

            container.innerHTML = filtered.map(function (event) {
                const percentage = Math.round(event.booked / event.capacity * 100);
                const isFull = event.booked >= event.capacity;
                return '<div class="col-md-4"><div class="card auk-card h-100">' +
                    '<div class="card-body p-4 d-flex flex-column">' +
                    '<div class="event-card-heading"><h4 class="card-title fw-bold m-0">' +
                    escapeHTML(event.title) + '</h4><span class="' + (isFull ? "badge-full" : "badge-available") + '">' +
                    (isFull ? "Full — Waitlist Active" : "Available") + '</span></div>' +
                    '<p class="mb-1 text-muted"><i class="bi bi-calendar3 me-2"></i>Date: ' + escapeHTML(event.date) + '</p>' +
                    '<p class="mb-1 text-muted"><i class="bi bi-geo-alt-fill me-2"></i>Venue: ' + escapeHTML(event.venue) + '</p>' +
                    '<p class="mb-3 text-muted"><i class="bi bi-people-fill me-2"></i>Seats: ' + event.booked + '/' + event.capacity + ' Seats Booked</p>' +
                    '<div class="progress mb-4"><div class="progress-bar ' + (isFull ? "bg-danger" : "progress-bar-auk") +
                    '" role="progressbar" aria-label="' + percentage + ' percent of seats booked" style="width: ' +
                    percentage + '%" aria-valuenow="' + percentage + '" aria-valuemin="0" aria-valuemax="100"></div></div>' +
                    '<div class="mt-auto"><a href="event-details.html?id=' + escapeHTML(encodeURIComponent(event.id)) +
                    '" class="btn btn-auk-gold w-100">View Details & Register</a></div></div></div></div>';
            }).join("");

            emptyMessage.hidden = filtered.length !== 0;
        }

        if (!search || !category || !venue || !emptyMessage) {
            return;
        }
        search.addEventListener("input", applyFilters);
        category.addEventListener("change", applyFilters);
        venue.addEventListener("change", applyFilters);
        applyFilters();
    }

    function renderEventDetails() {
        const title = document.querySelector("#eventTitle");
        if (!title) {
            return;
        }

        const events = getEvents();
        const eventId = new URLSearchParams(window.location.search).get("id") || "python-workshop";
        const event = events.find(function (item) { return item.id === eventId; }) || events[0];
        if (!event) {
            showMessage(document.querySelector("#eventMessage"), "No event information is available.", "warning");
            return;
        }

        title.textContent = event.title;
        document.querySelector("#eventVenue").textContent = "Venue: " + event.venue;
        document.querySelector("#eventDescription").textContent = event.description;
        document.querySelector("#eventSpeaker").textContent = event.speaker;
        document.querySelector("#eventHosts").textContent = event.hosts;
        document.querySelector("#eventDate").textContent = event.date;
        document.querySelector("#eventCapacity").textContent = event.booked + "/" + event.capacity + " Seats Booked";

        const percentage = Math.round(event.booked / event.capacity * 100);
        const progress = document.querySelector("#eventProgress");
        progress.className = "progress-bar " + (event.booked >= event.capacity ? "bg-danger" : "progress-bar-auk");
        progress.style.width = percentage + "%";
        progress.setAttribute("aria-valuenow", percentage);
        progress.setAttribute("aria-label", percentage + " percent of seats booked");

        const user = getUser();
        const bookings = getBookings();
        const userBooking = user && bookings.find(function (booking) {
            return booking.userId === user.id && booking.eventId === event.id;
        });
        const reserveButton = document.querySelector("#reserveButton");
        const waitlistButton = document.querySelector("#waitlistButton");
        const cancelButton = document.querySelector("#cancelBookingButton");

        reserveButton.hidden = Boolean(userBooking) || event.booked >= event.capacity;
        waitlistButton.hidden = Boolean(userBooking) || event.booked < event.capacity;
        cancelButton.hidden = !userBooking;
        if (userBooking && userBooking.status === "waitlist") {
            showMessage(document.querySelector("#eventMessage"), "You are #" + userBooking.position + " on the waitlist.", "warning");
        }

        function addBooking(status) {
            const currentUser = getUser();
            if (!currentUser) {
                showMessage(document.querySelector("#eventMessage"), "Please sign in before booking or joining a waitlist.", "warning");
                return;
            }
            const currentBookings = getBookings();
            const alreadyBooked = currentBookings.some(function (booking) {
                return booking.userId === currentUser.id && booking.eventId === event.id;
            });
            if (alreadyBooked) {
                showMessage(document.querySelector("#eventMessage"), "You already have a booking for this event.", "info");
                return;
            }

            const currentEvents = getEvents();
            const currentEvent = currentEvents.find(function (item) { return item.id === event.id; });
            const statusToSave = currentEvent.booked >= currentEvent.capacity ? "waitlist" : status;
            const position = currentBookings
                .filter(function (booking) { return booking.eventId === event.id && booking.status === "waitlist"; })
                .reduce(function (highest, booking) { return Math.max(highest, booking.position || 0); }, 0) + 1;
            const seat = currentEvent.booked < currentEvent.capacity ? currentEvent.booked + 1 : null;

            currentBookings.push({
                userId: currentUser.id,
                eventId: event.id,
                status: statusToSave,
                seat: seat,
                position: statusToSave === "waitlist" ? position : null
            });
            if (statusToSave === "confirmed") {
                currentEvent.booked += 1;
                localStorage.setItem(storageKeys.events, JSON.stringify(currentEvents));
            }
            localStorage.setItem(storageKeys.bookings, JSON.stringify(currentBookings));
            showMessage(document.querySelector("#eventMessage"), statusToSave === "waitlist"
                ? "You have joined the waitlist at position #" + position + "."
                : "Your seat has been reserved. Seat number: " + seat + ".", statusToSave === "waitlist" ? "warning" : "success");
            renderEventDetails();
        }

        reserveButton.onclick = function () { addBooking("confirmed"); };
        waitlistButton.onclick = function () { addBooking("waitlist"); };
        cancelButton.onclick = function () {
            if (!user) {
                return;
            }
            const promoted = cancelBooking(user, event.id);
            showMessage(document.querySelector("#eventMessage"), promoted
                ? "Your booking was cancelled and the next person on the waitlist was promoted."
                : "Your booking has been cancelled.", "success");
            renderEventDetails();
        };
    }

    function renderBookings() {
        const container = document.querySelector("#bookingCards");
        if (!container || !requireRole(["student", "admin"])) {
            return;
        }

        const user = getUser();
        const events = getEvents();
        const bookings = getBookings().filter(function (booking) { return booking.userId === user.id; });
        const confirmed = bookings.filter(function (booking) { return booking.status === "confirmed"; });
        const waiting = bookings.filter(function (booking) { return booking.status === "waitlist"; });
        const bookingMessage = document.querySelector("#bookingMessage");
        document.querySelector("#noBookingsMessage").hidden = confirmed.length !== 0;
        document.querySelector("#noWaitlistMessage").hidden = waiting.length !== 0;

        container.innerHTML = confirmed.map(function (booking) {
            const event = events.find(function (item) { return item.id === booking.eventId; });
            if (!event) {
                return "";
            }
            return '<div class="col-md-4"><div class="card shadow-sm border-0 h-100"><div class="card-body p-4 d-flex flex-column">' +
                '<h5 class="fw-bold">' + escapeHTML(event.title) + '</h5><p class="mb-1 text-muted">Date: ' + escapeHTML(event.date) +
                '</p><p class="mb-1 text-muted">Venue: ' + escapeHTML(event.venue) + '</p><p class="mb-4 text-muted">Seat Number: Seat ' +
                escapeHTML(booking.seat) + '</p><button class="btn btn-auk-success w-100 mt-auto" data-cancel-event="' +
                escapeHTML(event.id) + '">Cancel Seat</button></div></div></div>';
        }).join("");

        const waitlist = document.querySelector("#waitlistItems");
        waitlist.innerHTML = waiting.map(function (booking) {
            const event = events.find(function (item) { return item.id === booking.eventId; });
            return event ? '<li class="list-group-item d-flex justify-content-between align-items-center py-3"><span class="fw-semibold">' +
                escapeHTML(event.title) + '</span><span class="badge bg-warning text-dark p-2 fs-6">You are #' +
                escapeHTML(booking.position) + ' in line</span></li>' : "";
        }).join("");

        document.querySelectorAll("[data-cancel-event]").forEach(function (button) {
            button.addEventListener("click", function () {
                const eventId = button.dataset.cancelEvent;
                const promoted = cancelBooking(user, eventId);
                showMessage(bookingMessage, promoted
                    ? "Reservation cancelled. The next person on the waitlist has been promoted."
                    : "Reservation cancelled.", "success");
                renderBookings();
            });
        });
    }

    function renderAdminEvents() {
        const list = document.querySelector("#adminEventsList");
        if (!list || !requireRole("admin")) {
            return;
        }
        const events = getEvents();
        list.innerHTML = events.map(function (event) {
            const eventId = escapeHTML(event.id);
            return '<div class="list-group-item border rounded-3 p-3 shadow-xs">' +
                '<div class="d-flex justify-content-between align-items-start gap-3">' +
                '<div><h5 class="fw-bold mb-1">' + escapeHTML(event.title) +
                '</h5><p class="mb-1 text-muted small">Date: ' + escapeHTML(event.date) +
                '</p><p class="mb-0 text-muted small">Venue: ' + escapeHTML(event.venue) + ' · Seats booked: ' +
                escapeHTML(event.booked) + '/' + escapeHTML(event.capacity) + '</p></div>' +
                '<div class="d-flex gap-2"><button type="button" class="btn btn-outline-secondary btn-sm" data-edit-event="' +
                eventId + '" data-bs-toggle="modal" data-bs-target="#editEventModal">Edit</button>' +
                '<button type="button" class="btn btn-outline-danger btn-sm" data-delete-event="' + eventId +
                '" data-bs-toggle="modal" data-bs-target="#deleteEventModal">' +
                'Delete</button></div></div></div>';
        }).join("");
        const count = document.querySelector("#publishedCount");
        if (count) {
            count.textContent = "Total: " + events.length + " Published";
        }

        list.querySelectorAll("[data-edit-event]").forEach(function (button) {
            button.addEventListener("click", function () {
                const event = events.find(function (item) { return item.id === button.dataset.editEvent; });
                if (!event) {
                    return;
                }
                const form = document.querySelector("#editEventForm");
                form.dataset.eventId = event.id;
                document.querySelector("#editEventTitle").value = event.title;
                document.querySelector("#editEventDescription").value = event.description;
                document.querySelector("#editEventCategory").value = event.category;
                document.querySelector("#editEventVenue").value = event.venue;
                document.querySelector("#editEventDate").value = event.dateValue || toLocalDateTime(event.date);
                document.querySelector("#editEventCapacity").value = event.capacity;
                document.querySelector("#editEventMessage").hidden = true;
            });
        });

        list.querySelectorAll("[data-delete-event]").forEach(function (button) {
            button.addEventListener("click", function () {
                const event = events.find(function (item) { return item.id === button.dataset.deleteEvent; });
                if (!event) {
                    return;
                }
                eventPendingDelete = event.id;
                document.querySelector("#deleteEventTitle").textContent = event.title;
            });
        });
    }

    const deleteEventModal = document.querySelector("#deleteEventModal");
    const confirmDeleteButton = document.querySelector("#confirmDeleteEvent");
    if (deleteEventModal && confirmDeleteButton) {
        deleteEventModal.addEventListener("hidden.bs.modal", function () {
            eventPendingDelete = null;
        });
        confirmDeleteButton.addEventListener("click", function () {
            if (!eventPendingDelete) {
                return;
            }
            const eventId = eventPendingDelete;
            const events = getEvents();
            localStorage.setItem(storageKeys.events, JSON.stringify(events.filter(function (event) {
                return event.id !== eventId;
            })));
            localStorage.setItem(storageKeys.bookings, JSON.stringify(getBookings().filter(function (booking) {
                return booking.eventId !== eventId;
            })));
            eventPendingDelete = null;
            window.bootstrap.Modal.getOrCreateInstance(deleteEventModal).hide();
            showMessage(document.querySelector("#createEventMessage"), "Event was successfully deleted.", "success");
            renderAdminEvents();
        });
    }

    function toLocalDateTime(date) {
        const parsed = new Date(date);
        if (Number.isNaN(parsed.getTime())) {
            return "";
        }
        return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }

    document.querySelectorAll("[data-nav='signout']").forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            localStorage.removeItem(storageKeys.user);
            window.location.href = "index.html";
        });
    });

    const signInForm = document.querySelector("#signInForm");
    if (signInForm) {
        signInForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const email = document.querySelector("#signinEmail").value.trim().toLowerCase();
            const password = document.querySelector("#signinPassword").value;
            const message = document.querySelector("#signInMessage");
            const user = getUsers().find(function (item) {
                return item.email.toLowerCase() === email && item.password === password;
            });

            if (!user) {
                showMessage(message, "Unable to sign in. Check your email and password and try again.", "danger");
                return;
            }
            localStorage.setItem(storageKeys.user, JSON.stringify({
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }));
            window.location.href = user.role === "admin" ? "admin-dashboard.html" : "my-bookings.html";
        });
    }

    const registerForm = document.querySelector("#registerForm");
    if (registerForm) {
        registerForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const name = document.querySelector("#signupName").value.trim();
            const id = document.querySelector("#signupId").value.trim();
            const email = document.querySelector("#signupEmail").value.trim().toLowerCase();
            const password = document.querySelector("#signupPassword").value;
            const message = document.querySelector("#registerMessage");
            if (!email.endsWith("@auk.edu.kw")) {
                showMessage(message, "Please use your university email address ending in @auk.edu.kw.", "danger");
                return;
            }
            if (getUsers().some(function (user) {
                return user.email.toLowerCase() === email || user.id.toLowerCase() === id.toLowerCase();
            })) {
                showMessage(message, "An account already uses this email address or university ID. Please sign in instead.", "warning");
                return;
            }
            const users = readList(storageKeys.users, []);
            users.push({ id: id, name: name, email: email, password: password, role: "student" });
            localStorage.setItem(storageKeys.users, JSON.stringify(users));
            showMessage(message, "Your account was created successfully. You can now sign in.", "success");
            registerForm.reset();
        });
    }

    const createEventForm = document.querySelector("#createEventForm");
    if (createEventForm) {
        createEventForm.addEventListener("submit", function (event) {
            event.preventDefault();
            if (!requireRole("admin")) {
                return;
            }
            const events = getEvents();
            const dateValue = document.querySelector("#eventDateInput").value;
            const newEvent = {
                id: "event-" + Date.now(),
                title: document.querySelector("#eventNameInput").value.trim(),
                description: document.querySelector("#eventDescriptionInput").value.trim(),
                category: document.querySelector("#eventCategoryInput").value,
                categoryLabel: document.querySelector("#eventCategoryInput").selectedOptions[0].textContent,
                venue: document.querySelector("#eventVenueInput").value.trim(),
                date: new Date(dateValue).toLocaleString(),
                dateValue: dateValue,
                booked: 0,
                capacity: Number(document.querySelector("#eventCapacityInput").value),
                speaker: "To be announced",
                hosts: "AUK Events"
            };
            events.push(newEvent);
            localStorage.setItem(storageKeys.events, JSON.stringify(events));
            createEventForm.reset();
            showMessage(document.querySelector("#createEventMessage"), "Event was successfully created.", "success");
            renderAdminEvents();
        });
    }

    const editEventForm = document.querySelector("#editEventForm");
    if (editEventForm) {
        editEventForm.addEventListener("submit", function (event) {
            event.preventDefault();
            if (!requireRole("admin")) {
                return;
            }

            const events = getEvents();
            const editedEvent = events.find(function (item) {
                return item.id === editEventForm.dataset.eventId;
            });
            const capacity = Number(document.querySelector("#editEventCapacity").value);
            const message = document.querySelector("#editEventMessage");

            if (!editedEvent) {
                showMessage(message, "This event could not be found. Refresh the page and try again.", "danger");
                return;
            }
            if (capacity < editedEvent.booked) {
                showMessage(message, "Maximum capacity cannot be less than the number of seats already booked.", "danger");
                return;
            }

            editedEvent.title = document.querySelector("#editEventTitle").value.trim();
            editedEvent.description = document.querySelector("#editEventDescription").value.trim();
            editedEvent.category = document.querySelector("#editEventCategory").value;
            editedEvent.categoryLabel = document.querySelector("#editEventCategory").selectedOptions[0].textContent;
            editedEvent.venue = document.querySelector("#editEventVenue").value.trim();
            editedEvent.dateValue = document.querySelector("#editEventDate").value;
            editedEvent.date = new Date(editedEvent.dateValue).toLocaleString();
            editedEvent.capacity = capacity;

            localStorage.setItem(storageKeys.events, JSON.stringify(events));
            window.bootstrap.Modal.getOrCreateInstance(document.querySelector("#editEventModal")).hide();
            showMessage(document.querySelector("#createEventMessage"), "Event was successfully updated.", "success");
            renderAdminEvents();
        });
    }

    if (new URLSearchParams(window.location.search).get("tab") === "register") {
        const signupTab = document.querySelector("#signup-tab");
        if (signupTab && window.bootstrap) {
            window.bootstrap.Tab.getOrCreateInstance(signupTab).show();
        }
    }

    updateNavigation();

    if (document.querySelector("#bookingCards")) {
        renderBookings();
    }
    if (document.querySelector("#adminEventsList")) {
        renderAdminEvents();
    }
    renderEvents();
    renderEventDetails();
});
