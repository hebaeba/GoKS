# Installed only on explicit request. The desktop host sets the working directory
# to the GoKS.exe directory, never to a renderer-supplied path.
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
# Progress is stage-based (not a byte-counter). Each message is a single UTF-8 JSON line.
function Report($label,$percent){ Write-Output (@{progress=$true;stage=$label;percent=$percent}|ConvertTo-Json -Compress) }
$stage=$null
$code='write'
try {
 $base=(Get-Location).ProviderPath
 $human=![string]::IsNullOrEmpty($env:GOKS_HUMAN_CFG)
 $folder=if($human){'katago-human'}else{'katago'}
 $backend=$env:GOKS_BACKEND
 if(!$backend){$backend='eigen'}
 if($backend -eq 'latest'){
  $code='download'
  [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
  $latest=Invoke-RestMethod -Uri 'https://api.github.com/repos/lightvector/KataGo/releases/latest' -Headers @{'User-Agent'='GoKS-version'} -TimeoutSec 20
  Write-Output (@{tag=$latest.tag_name}|ConvertTo-Json -Compress)
  return
 }
 if($backend -eq 'detect'){
  $gpu=@(); $drivers=@(); $cpu=''; $os=''
  try {
   foreach($card in (Get-CimInstance Win32_VideoController -OperationTimeoutSec 8)){
    if($card.Name){$gpu+=[string]$card.Name; $drivers+=[string]$card.DriverVersion}
   }
  }catch{}
  try {
   $win=Get-CimInstance Win32_OperatingSystem -OperationTimeoutSec 8
   $os=($win.Caption+' '+$win.OSArchitecture+' (Build '+$win.BuildNumber+')')
  }catch{}
  try {$cpu=(Get-CimInstance Win32_Processor -OperationTimeoutSec 8 | Select-Object -First 1).Name}catch{}
  $dll=@()
  foreach($dir in (@($base)+($env:Path -split ';'))){
   if(!$dir -or $dir -notmatch '^[A-Za-z]:[\\/]'){continue}
   foreach($pattern in 'cudnn64_*.dll','nvinfer_*.dll','cudart64_*.dll'){
    $dll+=@(Get-ChildItem -LiteralPath $dir -Filter $pattern -File -ErrorAction SilentlyContinue | ForEach-Object {$_.Name})
   }
  }
  Write-Output (@{gpu=$gpu;drivers=$drivers;os=$os;cpu=$cpu;avx2=($env:GOKS_AVX2 -eq '1');dll=@($dll|Sort-Object -Unique)}|ConvertTo-Json -Compress)
  return
 }
 $packages=@{eigen='eigen';eigenavx2='eigenavx2';opencl='opencl';directml='onnx1.24.4-directml';openvino='onnx-openvino2026.2.1';gfx103X='rocm7.13-gfx103X';gfx110X='rocm7.13-gfx110X';gfx1151='rocm7.13-gfx1151';gfx120X='rocm7.13-gfx120X'}
 if(!$packages.ContainsKey($backend)){throw 'backend'}
 $folder+='-1.19.0-'+$backend
 $dest=Join-Path $base $folder
 # Existing katago directories may have a missing model. Always permit repair.
 # Installation is built and verified in staging before any existing files move.
 $stage=Join-Path $base ('.goks-install-'+[guid]::NewGuid().ToString('N'))
 [void][IO.Directory]::CreateDirectory($stage)
 $asset='katago-v1.19.0-'+$packages[$backend]+'-windows-x64.zip'
 $model='kata1-b10c128-s1141046784-d204142634.txt.gz'
 $zip=Join-Path $stage $asset
 Report 'KataGoをダウンロード中' 0
 $code='download'
 [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
 $release=Invoke-RestMethod -Uri 'https://api.github.com/repos/lightvector/KataGo/releases/tags/v1.19.0' -Headers @{'User-Agent'='GoKS-engine-setup'} -TimeoutSec 45
 $meta=@($release.assets | Where-Object name -eq $asset)
 $code='verify'
 if($meta.Count -ne 1 -or $meta[0].digest -notmatch '^sha256:[a-fA-F0-9]{64}$'){throw 'digest'}
 $code='download'
 Invoke-WebRequest -UseBasicParsing -TimeoutSec 1800 -Uri ('https://github.com/lightvector/KataGo/releases/download/v1.19.0/'+$asset) -OutFile $zip
 Report 'KataGoをダウンロード中' 30
 $code='verify'
 if('sha256:'+(Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $meta[0].digest){throw 'zip'}
 Report 'KataGoを展開中' 35
 $code='extract'
 $unpack=Join-Path $stage 'unpacked'
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 [IO.Compression.ZipFile]::ExtractToDirectory($zip,$unpack)
 $exe=@(Get-ChildItem -LiteralPath $unpack -Recurse -File | Where-Object {$_.Name -in 'katago.exe','katago-eigen.exe'})
 if($exe.Count -ne 1){throw 'exe'}
 $root=$exe[0].Directory.FullName
 $models=Join-Path $root 'models'
 [void][IO.Directory]::CreateDirectory($models)
 $file=Join-Path $models $model
 Report 'モデルをダウンロード中' 50
 $code='download'
 Invoke-WebRequest -UseBasicParsing -TimeoutSec 300 -Uri ('https://media.katagotraining.org/uploaded/networks/models/kata1/'+$model) -OutFile $file
 Report 'モデルを配置中' 80
 $code='verify'
 $stream=[IO.File]::OpenRead($file)
 try {
  $gz=New-Object IO.Compression.GZipStream($stream,[IO.Compression.CompressionMode]::Decompress)
  try {$sha=[Security.Cryptography.SHA256]::Create();try {$hash=[BitConverter]::ToString($sha.ComputeHash($gz)).Replace('-','')}finally{$sha.Dispose()}} finally {$gz.Dispose()}
 } finally {$stream.Dispose()}
 if($hash -ne '3086fce524b9e7a8a979f6eed740d095ef8f3891233b60c709e3d640f997bc13'){throw 'model'}
 $workdir='./'+$folder
 $info=@{exe=($workdir+'/'+$exe[0].Name);model=($workdir+'/models/'+$model);workdir=$workdir;config=''}
 if($human){
  $humanName='b18c384nbt-humanv0.bin.gz'
  $humanFile=Join-Path $models $humanName
  Report '人間型モデルをダウンロード中' 82
  $code='download'
  Invoke-WebRequest -UseBasicParsing -TimeoutSec 600 -Uri ('https://github.com/lightvector/KataGo/releases/download/v1.15.0/'+$humanName) -OutFile $humanFile
  $code='verify'
  if((Get-FileHash -LiteralPath $humanFile -Algorithm SHA256).Hash -ne '637746e44f0efe00ad1245a50aa9bbf0716efe364c43965ead97bd6835d84ab5'){throw 'human model'}
  $code='write'
  $cfg=$env:GOKS_HUMAN_CFG
  $info.config=$workdir+'/human_gtp.cfg'
  $info.extraArgs=@('-human-model',('models/'+$humanName))
 }
 if(!$human){$cfg=$env:GOKS_DEFAULT_CFG}
 if($backend -in 'directml','openvino'){
  $cfg+="`nonnxProvider = "+$backend+"`n"
  if(!$human){$info.config=$workdir+'/default_gtp.cfg'}
 }
 if($info.config){[IO.File]::WriteAllText((Join-Path $root ([IO.Path]::GetFileName($info.config))),$cfg)}
 Report 'エンジンを登録中' 95
 $code='write'
 if (Test-Path -LiteralPath $dest) {
  $backup=Join-Path $base ('.goks-katago-backup-'+[guid]::NewGuid().ToString('N'))
  [IO.Directory]::Move($dest,$backup)
  try { [IO.Directory]::Move($root,$dest) }
  catch {
   # Restore the original installation when committing the new one fails.
   if (!(Test-Path -LiteralPath $dest) -and (Test-Path -LiteralPath $backup)) {
    [IO.Directory]::Move($backup,$dest)
   }
   throw
  }
  # A backup is kept to protect custom models/configurations in the old folder.
  $info.backup='./'+[IO.Path]::GetFileName($backup)
 } else {
  [IO.Directory]::Move($root,$dest)
 }
 Report 'エンジンを登録中' 100
 $result=$info
} catch {$result=@{error=$code}}
finally {if($stage -and (Test-Path -LiteralPath $stage)){Remove-Item -LiteralPath $stage -Force -Recurse -ErrorAction SilentlyContinue}}
Write-Output ($result|ConvertTo-Json -Compress)
