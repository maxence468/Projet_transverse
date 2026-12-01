const signalements = document.getElementById('signalements')
const categorie = document.getElementById('categorie')

async function getSignalements(filtre) {
    let url = "http://localhost:3000/api/signalements"

    if (filtre) {
        url += "?categorie=" + filtre
    }

    const response = await fetch(url);
    const data = await response.json();
    signalements.innerHTML = '';
    data.donnees.forEach(element => {
        const divPrincipale = document.createElement('div');
        divPrincipale.className = 'divPrincipale' 
        signalements.appendChild(divPrincipale);

        const adresse = document.createElement('p');
        adresse.textContent = element.adresse
        divPrincipale.appendChild(adresse)

        const categorie = document.createElement('p');
        categorie.textContent = element.categorie;
        divPrincipale.appendChild(categorie);

        const description = document.createElement('p');
        description.textContent = element.description;
        divPrincipale.appendChild(description);

        const btnDetail = document.createElement('a');
        btnDetail.textContent = 'Voir détail';
        btnDetail.href = ''
        divPrincipale.appendChild(btnDetail)
    });
}

async function getCategories() {
    const response = await fetch("http://localhost:3000/api/referentiel");
    const data = await response.json()
    data.categories.forEach(element => {
        const code = element.code;
        const libelle = element.libelle;
        const option = document.createElement('option')
        option.value = code;
        option.textContent = libelle
        categorie.appendChild(option)
    });
}

categorie.addEventListener("change", () => {
    getSignalements(categorie.value)
})


getCategories()
getSignalements()
