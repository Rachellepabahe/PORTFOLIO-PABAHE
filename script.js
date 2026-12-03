
const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuButton && navLinks) {
    menuButton.addEventListener("click", function () {

        navLinks.classList.toggle("show");

        const isOpen = navLinks.classList.contains("show");

        menuButton.setAttribute("aria-expanded", isOpen);
        menuButton.textContent = isOpen ? "✕" : "☰";
    });

    // Close menu after clicking a navigation link

    navLinks.querySelectorAll("a").forEach(function(link) {
        link.addEventListener("click", function() {
            navLinks.classList.remove("show");
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.textContent = "☰";
        });
    });
}

const mapElement = document.getElementById("map");

if (mapElement && window.L) {
    const map = L.map(mapElement, {
        center: [8.3678, 124.8663],
        zoom: 13,
        zoomControl: true,
        dragging: true
    });

   L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  {
    attribution: "Tiles © Esri, HERE, Garmin, USGS, OpenStreetMap contributors",
    maxZoom: 19
  }
).addTo(map);

   const locations = [
       {
           name: "My Home Area — Poblacion, Sumilao",
           coordinates: [8.2867866, 124.9484512],
           description: "Approximate public-area location in Poblacion, Sumilao, Bukidnon."
       },
       {
           name: "Manolo Fortich Municipal Hall",
           coordinates: [8.3717309, 124.8565153],
           description: "The municipal government office serving Manolo Fortich."
       },
       {
           name: "Manolo Fortich Municipal Police Station",
           coordinates: [8.3695445, 124.8680586],
           description: "Public police station along Sayre Highway."
       },
       {
           name: "Manolo Fortich Public Market",
           coordinates: [8.3657193, 124.8650061],
           description: "The town's public market in Tankulan."
       },
       {
           name: "Manolo Fortich Central Elementary School",
           coordinates: [8.3693917, 124.8643326],
           description: "A public elementary school along Sayre Highway."
       },
       {
           name: "Del Monte Golf and Country Club",
           coordinates: [8.377789, 124.8380238],
           description: "Golf course and country club in Manolo Fortich."
       },
       {
           name: "Dahilayan Adventure Park",
           coordinates: [8.2025293, 124.8586266],
           description: "Outdoor adventure destination in Barangay Dahilayan."
       },
       {
           name: "San Lorenzo Ruiz Church",
           coordinates: [8.3611756, 124.8102185],
           description: "Place of worship along Camp Phillips Road."
       },
       {
           name: "Alae Public Market",
           coordinates: [8.4272022, 124.8107771],
           description: "Public market serving the Alae area."
       },
       {
           name: "Alae Central Elementary School",
           coordinates: [8.4200362, 124.8136926],
           description: "Public elementary school in Alae."
       }
   ];

   const markerGroup = L.featureGroup();

   locations.forEach(function(location) {
       L.marker(location.coordinates)
           .bindPopup("<strong>" + location.name + "</strong><br>" + location.description)
           .addTo(markerGroup);
   });

   markerGroup.addTo(map);
   map.fitBounds(markerGroup.getBounds(), { padding: [24, 24], maxZoom: 13 });

   const searchForm = document.getElementById("mapSearchForm");
   const searchInput = document.getElementById("mapSearchInput");
   const suggestionsList = document.getElementById("mapSearchSuggestions");
   const searchStatus = document.getElementById("mapSearchStatus");

   if (searchForm && searchInput && suggestionsList && searchStatus) {
       let searchTimeout;
       let searchController;
       let searchRequestId = 0;
       let searchMarker;

       function clearSuggestions() {
           suggestionsList.replaceChildren();
           suggestionsList.hidden = true;
       }

       function getPlaceLabel(properties) {
           const context = [
               properties.locality,
               properties.district,
               properties.city,
               properties.state,
               properties.country
           ].filter(function(value, index, values) {
               return value && value !== properties.name && values.indexOf(value) === index;
           });

           return [properties.name].concat(context).join(", ");
       }

       function selectPlace(feature, label) {
           const coordinates = feature.geometry.coordinates;
           const location = [coordinates[1], coordinates[0]];
           const properties = feature.properties;
           const popup = document.createElement("div");
           const title = document.createElement("strong");

           title.textContent = properties.name;
           popup.appendChild(title);

           const context = [
               properties.locality,
               properties.district,
               properties.city,
               properties.state,
               properties.country
           ].filter(function(value, index, values) {
               return value && value !== properties.name && values.indexOf(value) === index;
           });

           if (context.length) {
               const details = document.createElement("div");
               details.textContent = context.join(", ");
               popup.appendChild(details);
           }

           if (searchMarker) {
               map.removeLayer(searchMarker);
           }

           map.setView(location, 16);
           searchMarker = L.marker(location).addTo(map);
           searchMarker.bindPopup(popup).openPopup();
           searchInput.value = label;
           clearSuggestions();
           searchStatus.textContent = "Showing selected location.";
       }

       async function searchPlaces(query, selectFirstResult) {
           if (searchController) {
               searchController.abort();
           }

           const controller = new AbortController();
           const requestId = ++searchRequestId;
           searchController = controller;
           searchStatus.textContent = "Searching places...";

           try {
               const url = "https://photon.komoot.io/api/?q=" +
                   encodeURIComponent(query) + "&limit=6&lang=en";
               const response = await fetch(url, { signal: controller.signal });

               if (!response.ok) {
                   throw new Error("Place search returned HTTP " + response.status);
               }

               const data = await response.json();

               if (requestId !== searchRequestId) {
                   return;
               }

               const results = Array.isArray(data.features) ? data.features.filter(function(feature) {
                   const coordinates = feature.geometry && feature.geometry.coordinates;
                   return feature.geometry &&
                       feature.geometry.type === "Point" &&
                       Array.isArray(coordinates) &&
                       Number.isFinite(coordinates[0]) &&
                       Number.isFinite(coordinates[1]) &&
                       feature.properties &&
                       typeof feature.properties.name === "string";
               }) : [];

               clearSuggestions();

               if (!results.length) {
                   searchStatus.textContent = "No matching places found.";
                   return;
               }

               results.forEach(function(feature) {
                   const label = getPlaceLabel(feature.properties);
                   const option = document.createElement("li");
                   const button = document.createElement("button");

                   option.setAttribute("role", "presentation");
                   button.type = "button";
                   button.setAttribute("role", "option");
                   button.textContent = label;
                   button.addEventListener("click", function() {
                       selectPlace(feature, label);
                   });
                   option.appendChild(button);
                   suggestionsList.appendChild(option);
               });

               if (selectFirstResult) {
                   const firstButton = suggestionsList.querySelector("button");
                   selectPlace(results[0], firstButton.textContent);
               } else {
                   suggestionsList.hidden = false;
                   searchStatus.textContent = results.length + " place suggestions.";
               }
           } catch (error) {
               if (error.name === "AbortError" || requestId !== searchRequestId) {
                   return;
               }

               clearSuggestions();
               searchStatus.textContent = "Place search is unavailable. Please try again.";
               console.error("Place search failed:", error);
           } finally {
               if (requestId === searchRequestId) {
                   searchController = null;
               }
           }
       }

       searchInput.addEventListener("input", function() {
           window.clearTimeout(searchTimeout);
           if (searchController) {
               searchController.abort();
               searchController = null;
               searchRequestId += 1;
           }

           const query = searchInput.value.trim();

           if (query.length < 3) {
               clearSuggestions();
               searchStatus.textContent = query ? "Enter at least 3 characters to search." : "";
               return;
           }

           searchStatus.textContent = "";
           searchTimeout = window.setTimeout(function() {
               searchPlaces(query, false);
           }, 500);
       });

       searchForm.addEventListener("submit", function(event) {
           event.preventDefault();
           window.clearTimeout(searchTimeout);
           const query = searchInput.value.trim();

           if (query.length < 3) {
               searchStatus.textContent = "Enter at least 3 characters to search.";
               return;
           }

           searchPlaces(query, true);
       });

       searchInput.addEventListener("keydown", function(event) {
           if (event.key === "Escape") {
               clearSuggestions();
           }
       });
   }
}

const activities = [
    {
        title: "Activity 1",
        description: "A simple webpage introducing my personal portfolio using HTML.",
        link: "https://rachellepabahe.github.io/activity1/",
        image: "images/activity1.png"
    },
    {
        title: "Activity 2",
        description: "A webpage showing my favorite fruits and bucket list using ordered and unordered HTML lists..",
        link: "https://rachellepabahe.github.io/activity1/Activity2.html",
        image: "images/activity2.png"

    },
    {
        title: "Activity 3",
        description: "A webpage displaying six images in an organized HTML table.",
        link: "https://rachellepabahe.github.io/activity1/Activity3.html",
        image: "images/activity3.png"
    },
    {
        title: "Activity 4",
        description: "A simple website with navigation links, an iframe, and separate Home, About, Products, and Contact pages using external CSS.",
        link: "https://rachellepabahe.github.io/activity1/Activity4/index.html",
        image: "images/activity4.png"
    },
    {
        title: "Activity 5",
        description: "A simple webpage demonstrating a JavaScript alert box triggered by a button click.",
        link: "https://rachellepabahe.github.io/activity1/Activity5.html",
        image: "images/activity5.png"
    },
    {
        title: "Activity 6",
        description: "A webpage demonstrating JavaScript prompts, user input, and displaying messages through button clicks.",
        link: "https://rachellepabahe.github.io/activity1/Activity6.html",
        image: "images/activity6.png"
    },
    {
        title: "Activity 7",
        description: "A webpage that performs basic arithmetic operations using JavaScript, including addition, subtraction, multiplication, division, and remainder.ivity.",
        link: "https://rachellepabahe.github.io/activity1/Activity7/Activity7.html",
        image: "images/Activity7.png"

    },
    {
        title: "Activity 8",
        description: "A webpage demonstrating JavaScript For, While, and Do-While loops by repeating user-entered text.",
        link: "https://rachellepabahe.github.io/activity1/activity8/activity8.html",
        image: "images/activity8.png"
    },
    {
        title: "Activity 9",
        description: "A webpage that generates and displays random numbers from 1 to 100 using JavaScript.",
        link: "https://rachellepabahe.github.io/activity1/activity9/activity9.html",
        image: "images/activity9.png"
    },
    {
        title: "Activity 10",
        description: "A webpage demonstrating JavaScript mouse events: onmousemove, onmouseenter, and onmouseover.",
        link: "https://rachellepabahe.github.io/activity1/Activity10/activity10.html",
        image: "images/activity10.png"
    },
    {
        title: "Activity 11",
        description: "A webpage that randomly selects a name from a user-provided list using JavaScript arrays.",
        link: "https://rachellepabahe.github.io/activity1/Activity11/activity11.html",
        image: "images/activity11.png"
    },
    {
        title: "Activity 12",
        description: "A webpage that fetches and displays user information from an API, including names, emails, and cities.",
        link: "https://rachellepabahe.github.io/even-driven/",
        image: "images/activity12.png"
    }
];

const activityGrid = document.getElementById("activityGrid");


activities.forEach((activity, index) => {

    const card = document.createElement("article");
    card.className = "activity-card";

    card.innerHTML = `
        <div class="activity-image">
            <img src="${activity.image}" alt="${activity.title}">
        </div>

        <div class="activity-info">
            <span class="activity-number">
                ACTIVITY ${(index + 1).toString().padStart(2, "0")}
            </span>

            <h3>${activity.title}</h3>

            <p>${activity.description}</p>

            <a href="${activity.link}"
               target="_blank"
               rel="noopener noreferrer"
               class="activity-link">
                VIEW ACTIVITY ↗
            </a>
        </div>
    `;

    activityGrid.appendChild(card);
});