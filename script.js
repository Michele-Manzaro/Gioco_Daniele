document.addEventListener('DOMContentLoaded', () => {

    // CONFIGURAZIONE GIOCO
    const gameConfig = {
        speed: 1, // Velocità di caduta (aumenta per rendere più difficile)
        spawnRate: 2500, // Millisecondi tra una ondata e l'altra
        maxNumber: 10 // Numeri da 1 a 10 (livello base)
    };

    let score = 0;
    let lives = 3;
    let currentAnswer = 0;
    let isGameRunning = false;
    let meteors = []; // Array per tracciare le meteore

    // DOM ELEMENTS
    const container = document.getElementById('space-area');
    const questionEl = document.getElementById('question');
    const scoreEl = document.getElementById('score-val');
    const livesEl = document.getElementById('lives-val');
    const overlay = document.getElementById('overlay');
    const btnStart = document.getElementById('btn-start');
    const turret = document.getElementById('turret');

    // CLICK START
    btnStart.addEventListener('click', startGame);

    // SPARO (Click su area di gioco)
    document.addEventListener('click', (e) => {
        if (!isGameRunning) return;

        // Se clicca su una meteora
        if (e.target.classList.contains('meteor')) {
            shootLaser(e.target);
        } else {
            // Spara a vuoto (effetto grafico)
            visualLaser(e.clientX, e.clientY, false);
        }
    });

    // MOVIMENTO CANNONE (Segue il mouse)
    document.addEventListener('mousemove', (e) => {
        if (!isGameRunning) return;
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight; // La base è in basso
        const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180 / Math.PI;
        // Correggiamo l'angolo perché atan2 parte da destra (0 deg)
        // Il cannone punta in alto (-90 deg). Limitiamo rotazione.
        let rotation = angle + 90;
        if (rotation > 60) rotation = 60;
        if (rotation < -60) rotation = -60;

        turret.style.transform = `translateX(-50%) rotate(${rotation}deg)`;
    });

    function startGame() {
        score = 0;
        lives = 3;
        updateUI();
        overlay.classList.add('hidden');
        isGameRunning = true;

        // Pulisce eventuali meteore vecchie
        container.innerHTML = '';
        meteors = [];

        generateProblem();
        gameLoop();
    }

    function generateProblem() {
        // Genera A + B
        const a = Math.floor(Math.random() * gameConfig.maxNumber) + 1;
        const b = Math.floor(Math.random() * gameConfig.maxNumber) + 1;
        currentAnswer = a + b;

        questionEl.innerText = `${a} + ${b} = ?`;

        spawnMeteors(currentAnswer);
    }

    function spawnMeteors(correctVal) {
        // Crea 3 meteore: 1 giusta, 2 sbagliate
        const correctIndex = Math.floor(Math.random() * 3);

        for (let i = 0; i < 3; i++) {
            let val;
            if (i === correctIndex) {
                val = correctVal;
            } else {
                // Genera numero sbagliato (diverso da quello giusto)
                do {
                    val = Math.floor(Math.random() * (gameConfig.maxNumber * 2)) + 1;
                } while (val === correctVal);
            }

            createMeteorElement(val, i);
        }
    }

    function createMeteorElement(value, slotIndex) {
        const el = document.createElement('div');
        el.classList.add('meteor');
        el.innerText = value;
        el.dataset.value = value; // Salviamo il valore per il controllo

        // Posizionamento orizzontale distribuito (3 corsie)
        const slotWidth = window.innerWidth / 3;
        const x = (slotIndex * slotWidth) + (slotWidth / 2) - 35; // -35 metà larghezza meteora

        el.style.left = x + 'px';
        el.style.top = '-80px'; // Parte sopra lo schermo

        container.appendChild(el);
        meteors.push({ element: el, y: -80 });
    }

    function gameLoop() {
        if (!isGameRunning) return;

        // Muovi meteore
        meteors.forEach((m, index) => {
            m.y += gameConfig.speed;
            m.element.style.top = m.y + 'px';

            // Se tocca il fondo (Game Over o danno)
            if (m.y > window.innerHeight - 100) {
                removeMeteor(index);
                // Se era quella giusta e l'hai persa -> Danno
                if (parseInt(m.element.dataset.value) === currentAnswer) {
                    takeDamage();
                    generateProblem(); // Nuova domanda se perdi quella giusta
                }
            }
        });

        requestAnimationFrame(gameLoop);
    }

    function shootLaser(targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const targetX = rect.left + rect.width / 2;
        const targetY = rect.top + rect.height / 2;

        const val = parseInt(targetEl.dataset.value);
        const isCorrect = val === currentAnswer;

        visualLaser(targetX, targetY, isCorrect);

        if (isCorrect) {
            // BOOM!
            createExplosion(targetX, targetY);
            targetEl.remove();
            // Rimuovi dall'array logico
            meteors = meteors.filter(m => m.element !== targetEl);

            score += 100;
            // Pulisci le altre meteore sbagliate che cadono
            clearAllMeteors();

            updateUI();
            // Prossimo livello
            setTimeout(generateProblem, 500);
        } else {
            // ERRORE
            document.body.classList.add('shake');
            setTimeout(() => document.body.classList.remove('shake'), 300);
            takeDamage();
        }
    }

    function visualLaser(tx, ty, isHit) {
        const laser = document.createElement('div');
        laser.classList.add('laser-beam');

        const startX = window.innerWidth / 2;
        const startY = window.innerHeight - 50;

        const deltaX = tx - startX;
        const deltaY = ty - startY;
        const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const angle = Math.atan2(deltaY, deltaX) * 180 / Math.PI;

        laser.style.height = length + 'px';
        laser.style.left = startX + 'px';
        laser.style.top = startY + 'px';
        laser.style.transform = `rotate(${angle - 90}deg)`;
        laser.style.background = isHit ? '#0f0' : '#f00'; // Verde se colpisci giusto (opzionale), rosso se sbagli

        document.body.appendChild(laser);
        setTimeout(() => laser.remove(), 100);
    }

    function createExplosion(x, y) {
        const boom = document.createElement('div');
        boom.classList.add('explosion');
        boom.style.left = (x - 40) + 'px';
        boom.style.top = (y - 40) + 'px';
        document.body.appendChild(boom);
        setTimeout(() => boom.remove(), 400);
    }

    function clearAllMeteors() {
        meteors.forEach(m => m.element.remove());
        meteors = [];
    }

    function removeMeteor(index) {
        if (meteors[index]) {
            meteors[index].element.remove();
            meteors.splice(index, 1);
        }
    }

    function takeDamage() {
        lives--;
        updateUI();
        if (lives <= 0) {
            gameOver();
        }
    }

    function updateUI() {
        scoreEl.innerText = score;
        let hearts = '';
        for (let i = 0; i < lives; i++) hearts += '❤️';
        livesEl.innerText = hearts;
    }

    function gameOver() {
        isGameRunning = false;
        overlay.classList.remove('hidden');
        document.getElementById('overlay-title').innerText = "GAME OVER";
        document.getElementById('overlay-subtitle').innerText = `Punti totali: ${score}`;
        btnStart.innerText = "RIPROVA";
    }
});
