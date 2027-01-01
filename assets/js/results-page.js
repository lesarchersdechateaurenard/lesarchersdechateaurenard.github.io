const resultsRoot=document.getElementById('results')
fetch('content/resultats.json',{cache:'no-store'}).then(response=>{
 if(!response.ok)throw Error()
 return response.json()
}).then(data=>ClubResults.draw(resultsRoot,data)).catch(()=>{
 resultsRoot.textContent='Impossible de charger les résultats. Actualisez la page pour réessayer.'
})
