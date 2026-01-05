$webClient = New-Object System.Net.WebClient
$assetsPath = "C:\Users\hp\Desktop\hotel-management\assets\fonts"

# Cairo 400
$webClient.DownloadFile("https://fonts.gstatic.com/s/cairo/v31/SLXgc1nY6HkvangtZmpQdkhzfH5lkSs2SgRjCAGMQ1z0hOA-W1Q.ttf", "$assetsPath\cairo-400.ttf")

# Cairo 600
$webClient.DownloadFile("https://fonts.gstatic.com/s/cairo/v31/SLXgc1nY6HkvangtZmpQdkhzfH5lkSs2SgRjCAGMQ1z0hD45W1Q.ttf", "$assetsPath\cairo-600.ttf")

# Cairo 700
$webClient.DownloadFile("https://fonts.gstatic.com/s/cairo/v31/SLXgc1nY6HkvangtZmpQdkhzfH5lkSs2SgRjCAGMQ1z0hAc5W1Q.ttf", "$assetsPath\cairo-700.ttf")

# Material Symbols
$webClient.DownloadFile("https://fonts.gstatic.com/s/materialsymbolsrounded/v305/syl0-zNym6YjUruM-QrEh7-nyTnjDwKNJ_190FjpZIvDmUSVOK7BDB_Qb9vUSzq3wzLK-P0J-V_Zs-QtQth3-jOcbTCVpeRL2w5rwZu2rIelXxI.ttf", "$assetsPath\material-icons.ttf")
