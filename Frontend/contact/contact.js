import { apiRequest } from "../js/api.js";

const form = document.getElementById("contactForm");
const message = document.getElementById("contactMessage");
form?.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "SENDING...";
    try {
        await apiRequest("/contact", {
            method: "POST",
            body: {
                name: document.getElementById("name").value.trim(),
                email: document.getElementById("email").value.trim(),
                subject: document.getElementById("subject").value,
                message: document.getElementById("message").value.trim()
            }
        });
        message.textContent = "Thank you. Your message has been submitted.";
        form.reset();
    } catch (error) {
        message.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = "SEND MESSAGE";
    }
});
