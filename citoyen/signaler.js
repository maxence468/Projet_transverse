const categorie = document.getElementById('categorie');
const sousCategorieSelect = document.getElementById('sousCategorie');
const compteurCar = document.getElementById('compteurCar');
const description = document.getElementById('description');
const planImage = document.getElementById('plan-image');
const plan = document.getElementById('plan');
const marqueur = document.getElementById('marqueur');
const form = document.getElementById('formSignalement');
const confirmation = document.getElementById('confirmation');
const reference = document.getElementById('reference');
const codeSuivi = document.getElementById('codeSuivi');
const copierCode = document.getElementById('copierCode');
const divLabelUser = document.getElementById('divLabelUser');
let categories = [];
let sauvegardes = JSON.parse(localStorage.getItem('sauvegardesCodesReferences')) || [];

async function getCategories() {
    const reponse = await fetch("http://localhost:3000/api/referentiel");
    const data = await reponse.json();
    categories = data.categories;
    data.categories.forEach(element => {
        const code = element.code;
        const libelle = element.libelle;
        const option = document.createElement('option');
        option.value = code;
        option.textContent = libelle;
        categorie.appendChild(option);
    });
}

categorie.addEventListener('change', () => {
    sousCategorieSelect.innerHTML = ''
    const option = document.createElement('option')
    option.textContent = '-- Sous catégories --'
    option.value = '';
    sousCategorieSelect.appendChild(option)

    categories.forEach(c => {
        if (c.code == categorie.value) {
            c.sousCategories.forEach(sousCategorie => {
                const option = document.createElement('option')
                const code = sousCategorie.code
                const libelle = sousCategorie.libelle
                option.value = code;
                option.textContent = libelle
                sousCategorieSelect.appendChild(option)

            })
        }
    })
})

description.addEventListener('input', () => {
    compteurCar.textContent = description.value.length + ' / 1000 caractères'
})

const versPlan = (e, img) => ({
    x: (e.offsetX / img.clientWidth) * 1000,
    y: 800 - (e.offsetY / img.clientHeight) * 800,
});


const versEcran = ({ x, y }) => ({
    left: `${x / 10}%`, top: `${100 - y / 8}%`
});

let point = { x: 500, y: 400 };
function choisir(p) {
    point = p;
    Object.assign(marqueur.style, versEcran(p));
    marqueur.hidden = false;
}

planImage.addEventListener('click', (e) => choisir(versPlan(e, planImage)));

plan.addEventListener('keydown', (e) => {
    const pas = {
        ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5],
        ArrowDown: [0, -5]
    }[e.key];
    if (pas) {
        e.preventDefault(); choisir({
            x: point.x + pas[0], y: point.y +
                pas[1]
        });
    }
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const donnees = {
        categorie: categorie.value,
        sousCategorie: sousCategorieSelect.value,
        description: description.value,
        x: point.x,
        y: point.y
    };

    const response = await fetch("http://localhost:3000/api/signalements", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(donnees)
    });

    const data = await response.json();
    divLabelUser.innerHTML = ''
    if (response.status === 201) {
        // Afficher la confirmation
        confirmation.hidden = false
        // Afficher data.reference
        reference.textContent = data.reference
        // Afficher data.codeSuivi
        codeSuivi.textContent = data.codeSuivi

        sauvegardes.push({ reference: data.reference, codeSuivi: data.codeSuivi })
        localStorage.setItem('sauvegardesCodesReferences', JSON.stringify(sauvegardes))
    }
    else {
        if (data.details) {
            Object.entries(data.details).forEach(([champ, message]) => {
                const label = document.createElement('p');
                label.textContent = message
                divLabelUser.appendChild(label)
            });
        }
    }
})

copierCode.addEventListener('click', () => {
    navigator.clipboard.writeText(codeSuivi.textContent);
})



getCategories()
