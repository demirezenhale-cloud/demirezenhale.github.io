(async () => {
    const URL = "my_model/";

    const sounds = {
        "arm": new Audio("my_sounds/Imagine-Dragons-Believer-_Official-Music-Video_.mp3"),
        "armen": new Audio("my_sounds/keepgoing.mp3"),
        "recht": new Audio("my_sounds/deep-tiger-growl-rumble-predator-sfx-337217.mp3")
    };

    const images = {
        "arm": "my_images/müzik logo.png",
        "armen": "my_images/cheetah-running-drawing-30734475.webp2.png",
        "recht": "my_images/kaplankuyruğukullanılacak.png",
        "Neutral": "my_images/boşsayfa.png",
        };

    let model = null, webcam = null;
    const confidenceThreshold = 0.75;
    const holdTime = 2000;
    const cooldown = 3000;
    const bufferSize = 5;
    const displayHoldDuration = 5000;

    const holdStart = {};
    const lastPlayed = {};
    const predictionBuffer = {};
    let currentDetectedClass = null;

    const imageDiv = document.getElementById("image-display");
    const predictionDiv = document.getElementById("prediction");

    document.getElementById("startCam").addEventListener("click", initWebcam);

    async function initWebcam() {

    
    // --- Initialize webcam ---
    try {
        webcam = new tmPose.Webcam(400, 300, true, { facingMode: "user" });
        await webcam.setup();
        await webcam.play();
        document.getElementById("webcam-container").appendChild(webcam.canvas);
        console.log("Webcam ready!");
    } catch (err) {
        console.error("Webcam initialization failed:", err);
        predictionDiv.innerText = "Webcam initialization failed!";
        return;
    }

    // --- Load model ---
    try {
        model = await tmPose.load(URL + "model.json", URL + "metadata.json");
        console.log("Model loaded!");
        predictionDiv.innerText = "Model loaded!";
    } catch (err) {
        console.error("Model loading failed:", err);
        predictionDiv.innerText = "Model loading failed!";
        return;
    }

    // --- Main loop ---
    
        try {
            const { pose, posenetOutput } = await model.estimatePose(webcam.canvas);
            if (!pose || !posenetOutput) return;

            const predictions = await model.predict(posenetOutput);
            console.log("Predictions:", predictions);

            if (predictions.length === 0) {
                predictionDiv.innerText = "No predictions";
                return;
            }

            const highest = predictions.reduce((a, b) => a.probability > b.probability ? a : b);
            const className = highest.className.trim();
            const prob = highest.probability;

            // Rolling buffer
            if (!predictionBuffer[className]) predictionBuffer[className] = [];
            predictionBuffer[className].push(prob);
            if (predictionBuffer[className].length > bufferSize) predictionBuffer[className].shift();
            const avgProb = predictionBuffer[className].reduce((a, b) => a + b, 0) / predictionBuffer[className].length;

            const now = Date.now();

            // --- Detection logic ---
            if (avgProb >= confidenceThreshold) {
                if (!holdStart[className]) holdStart[className] = now;

                if (now - holdStart[className] >= holdTime) {
                    if (!lastPlayed[className] || now - lastPlayed[className] > cooldown) {
                        lastPlayed[className] = now;

                        if (sounds[className]) sounds[className].play();
                        imageDiv.innerHTML = `<img src="${images[className]}" alt="${className}">`;
                        currentDetectedClass = className;

                        setTimeout(() => {
                            if (images["Completed"]) {
                                imageDiv.innerHTML = `<img src="${images["Completed"]}" alt="Completed">`;
                            }
                        }, 500);

                        setTimeout(() => {
                            imageDiv.innerHTML = `<img src="${images["Neutral"]}" alt="Neutral">`;
                            currentDetectedClass = null;
                        }, displayHoldDuration);
                    }
                    holdStart[className] = null;
                }
            } else {
                holdStart[className] = null;
                if (!currentDetectedClass) {
                    imageDiv.innerHTML = `<img src="${images["Neutral"]}" alt="Neutral">`;
                }
            }

            // Update prediction text
            predictionDiv.innerText =
                avgProb >= confidenceThreshold
                    ? `Detected: ${className} (${(avgProb * 100).toFixed(2)}%)`
                    : "No detection";

        } catch (err) {
            console.error("Prediction failed:", err);
            predictionDiv.innerText = "Prediction error! See console.";
        }
    }

    loop();
})();