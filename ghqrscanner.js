
document.addEventListener("DOMContentLoaded", function () {

    // GET HTML ELEMENTS

    const form = document.getElementById("qrForm");
    const urlInput = document.getElementById("websiteUrl");
    const result = document.getElementById("result");
    const qrContainer = document.getElementById("qrcode");
    const shownUrl = document.getElementById("shownUrl");
    const message = document.getElementById("message");
    const downloadBtn = document.getElementById("downloadBtn");
    const resetBtn = document.getElementById("resetBtn");

    let generatedUrl = "";


    // CHECK REQUIRED ELEMENTS

    if (
        !form ||
        !urlInput ||
        !result ||
        !qrContainer ||
        !downloadBtn ||
        !resetBtn
    ) {
        console.error("Some required HTML elements are missing.");
        return;
    }


    // DISPLAY MESSAGE

    function showMessage(text, type = "error") {

        message.textContent = text;

        message.style.color =
            type === "success" ? "#16803c" : "#c0392b";

    }


    // GENERATE QR CODE

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        showMessage("");

        const inputValue = urlInput.value.trim();

        if (!inputValue) {

            showMessage("Please enter a website URL.");

            return;

        }


        // VALIDATE WEBSITE URL

        let website;

        try {

            website = new URL(inputValue);

        } catch (error) {

            showMessage(
                "Invalid website URL. Enter a valid address."
            );

            return;

        }


        // ALLOW ONLY HTTP AND HTTPS

        if (
            website.protocol !== "https:" &&
            website.protocol !== "http:"
        ) {

            showMessage(
                "Please enter a website starting with http:// or https://."
            );

            return;

        }


        // CHECK QR CODE LIBRARY

        if (typeof QRCode === "undefined") {

            showMessage(
                "QR Code library is not available. Check your internet connection and refresh the page."
            );

            console.error("QRCode library failed to load.");

            return;

        }


        generatedUrl = website.href;


        // CLEAR PREVIOUS QR CODE

        qrContainer.innerHTML = "";

        result.hidden = true;


        try {

            // CREATE QR CODE

            new QRCode(qrContainer, {

                text: generatedUrl,

                width: 300,

                height: 300,

                colorDark: "#000000",

                colorLight: "#ffffff",

                correctLevel: QRCode.CorrectLevel.H

            });


            // SHOW WEBSITE URL

            shownUrl.textContent = generatedUrl;


            // DISPLAY RESULT

            result.hidden = false;


            showMessage(
                "QR code generated successfully!",
                "success"
            );


            console.log(
                "Generated QR Code URL:",
                generatedUrl
            );


            // SCROLL TO QR CODE

            result.scrollIntoView({

                behavior: "smooth",

                block: "nearest"

            });


        } catch (error) {

            console.error(
                "QR Code generation error:",
                error
            );

            qrContainer.innerHTML = "";

            result.hidden = true;

            showMessage(
                "Unable to generate QR code. Please try again."
            );

        }

    });



    // DOWNLOAD QR CODE

    downloadBtn.addEventListener("click", function () {

        if (!generatedUrl) {

            showMessage(
                "Generate a QR code before downloading."
            );

            return;

        }


        const canvas = qrContainer.querySelector("canvas");

        const image = qrContainer.querySelector("img");


        let downloadUrl;


        if (canvas) {

            downloadUrl = canvas.toDataURL("image/png");

        } else if (image && image.src) {

            downloadUrl = image.src;

        } else {

            showMessage(
                "QR code is not ready for download."
            );

            return;

        }


        // CREATE DOWNLOAD LINK

        const link = document.createElement("a");

        link.href = downloadUrl;

        link.download = "website-qr-code.png";

        document.body.appendChild(link);

        link.click();

        link.remove();


        showMessage(
            "QR code download started!",
            "success"
        );

    });



    // RESET GENERATOR

    resetBtn.addEventListener("click", function () {

        urlInput.value = "";

        qrContainer.innerHTML = "";

        shownUrl.textContent = "";

        generatedUrl = "";

        result.hidden = true;

        showMessage("");

        urlInput.focus();

    });


    console.log("QR Code Generator initialized successfully.");

});
