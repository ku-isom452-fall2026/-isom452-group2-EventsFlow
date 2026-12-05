// Sample data used by the front-end prototype. These records are not secure accounts.
window.AUK_DATA = {
    users: [
        {
            id: "student01",
            name: "AUK Student",
            email: "student@auk.edu.kw",
            password: "student123",
            role: "student"
        },
        {
            id: "admin01",
            name: "AUK Coordinator",
            email: "admin@auk.edu.kw",
            password: "admin123",
            role: "admin"
        }
    ],
    events: [
        {
            id: "theatre-play",
            title: "Student Theatre Play",
            category: "plays",
            categoryLabel: "Student Theatre Plays",
            date: "Dec 8, 2026, 6 PM",
            dateValue: "2026-12-08T18:00",
            venue: "Auditorium",
            booked: 26,
            capacity: 50,
            description: "A student-led theatre performance staged in the campus auditorium.",
            speaker: "AUK Theatre Club",
            hosts: "Student Theatre Group"
        },
        {
            id: "python-workshop",
            title: "Advanced Python Workshop",
            category: "workshops",
            categoryLabel: "Technical Workshops",
            date: "Dec 10, 2026, 10 AM",
            dateValue: "2026-12-10T10:00",
            venue: "Computer Lab B2",
            booked: 50,
            capacity: 50,
            description: "A hands-on workshop covering modularity, dictionary operations, code optimization, and practical Python development.",
            speaker: "Dr. Sarah Al-Fulaij",
            hosts: "Dr. Sarah Al-Fulaij, Dr. Asraron Al-Kuwaij"
        },
        {
            id: "student-concert",
            title: "Student Working Concert",
            category: "plays",
            categoryLabel: "Student Theatre Plays",
            date: "Dec 12, 2026, 6 PM",
            dateValue: "2026-12-12T18:00",
            venue: "Auditorium B2",
            booked: 50,
            capacity: 50,
            description: "A campus concert featuring performances by AUK students.",
            speaker: "AUK Music Society",
            hosts: "Student Activities"
        }
    ],
    bookings: [
        { userId: "student01", eventId: "theatre-play", seat: 14, status: "confirmed" },
        { userId: "student01", eventId: "python-workshop", seat: 16, status: "waitlist", position: 2 },
        { userId: "student01", eventId: "student-concert", seat: 14, status: "waitlist", position: 3 }
    ]
};
