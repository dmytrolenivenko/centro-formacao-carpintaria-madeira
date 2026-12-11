document.getElementById("f").addEventListener("submit",function(e){
 e.preventDefault();
 var n=document.getElementById("num").value.trim().toUpperCase().replace(/\s+/g,"");
 var dn=document.getElementById("dn").value;
 var r=document.getElementById("res");r.style.display="block";
 var c=(window.CERTIFICADOS||[]).filter(function(x){return x.numero.toUpperCase()===n&&(!x.nascimento||!dn||x.nascimento===dn)})[0];
 if(c&&c.nascimento&&!dn){c=null}
 if(c){r.className="ok";r.innerHTML="<b>Certificado válido.</b><br>Titular: "+c.nome+"<br>Curso: "+c.curso+"<br>Data de conclusão: "+c.data.split("-").reverse().join("/")}
 else{r.className="no";r.innerHTML="<b>Não foi possível validar este certificado.</b><br>Confirme o número e, se o certificado tiver data de nascimento associada, indique-a. Se o problema continuar, contacte o Centro."}
});
