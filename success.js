
document.addEventListener("DOMContentLoaded", function () {

    let seconds = 15;

    const countdown = document.getElementById("countdown");

    if (!countdown) return;

    const timer = setInterval(function () {

        seconds--;

        if (seconds > 0) {

            countdown.textContent =
                "Redirecting to homepage in " +
                seconds + " seconds...";

        } else {

            clearInterval(timer);

            countdown.textContent = "Taking you to the homepage...";

            window.location.href = "homepage.html";

        }

    }, 1000);

});