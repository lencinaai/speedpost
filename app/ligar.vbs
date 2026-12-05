' Icone Speed Post: liga o app sem janela de terminal, abre a tela e, se estava desligado, chama o Claude.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
pasta = fso.GetParentFolderName(WScript.ScriptFullName)
node = "C:\Program Files\nodejs\node.exe"
If Not fso.FileExists(node) Then node = "node"
r = sh.Run("""" & node & """ """ & pasta & "\speed.mjs"" ligar abrir=sim claude=sim", 0, True)
If r <> 0 Then MsgBox "O Speed Post nao ligou. Veja app\dados\servidor.log ou peca ajuda ao Claude.", 48, "Speed Post"
