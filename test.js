fetch("https://bible-api.com/John%203:16")
  .then(res => res.json())
  .then(data => console.log(data))
  .catch(err => console.error(err));
