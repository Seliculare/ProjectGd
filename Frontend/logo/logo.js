/*const box = document.getElementById("border");
let active = false;
document.getElementById("switch").addEventListener('click',() =>{
	active = !active;
	box.style.strokeDashoffset = active ? "-350" : "150";
});*/
export async function loadComponents() {
	const response = await fetch("/Frontend/logo/logo.html");
	const logo = await response.text();
	document.querySelector(".logoDiv").innerHTML = logo;
	createStars();
}
const starray = [];
const padding = 15;
function createStars(){
	const field = document.querySelector(".field");
	const star = document.querySelector(".outerStar");
	const starBox = document.querySelector(".starBox");
	const space = field.getBoundingClientRect();
	const logo = star.getBoundingClientRect();
	let x = Math.random() * space.width;
	let y = Math.random() * space.height;
	const topY = (logo.top + logo.bottom) / 2 - space.top - padding;
	const topX = (logo.left + logo.right) / 2 - space.left;
	if(((x > topX + padding && y < topY) || (x < topX - padding && y < topY)) && starray.length < 3){
		const newStar = document.createElement("span");
		const position = {left: x, top: y};
		newStar.classList.add("sparkle");
		newStar.style.left = `${x}px`;
		newStar.style.top = `${y}px`;
		starBox.appendChild(newStar);
		newStar.addEventListener("animationend", () => {
			newStar.remove();
			const index = starray.indexOf(position);
			if (index != -1){
				starray.splice(index, 1);
			}
		})
		if (starray.some((element) => {
			return distance(position, element) < 80;
		})){
			
		}
		starray.push(position);
	}
	setTimeout(createStars, 400);
}
function distance(a, b){
	return Math.sqrt((b.left - a.left) ** 2 + (b.top - a.top) ** 2);
}