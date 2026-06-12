/**
 * Greenworks — đồng bộ, cài đặt và publish Steam Workshop mod qua raw Steam.api.
 *
 * Chỉ tồn tại trong bản Steam desktop. Module này thao tác trực tiếp filesystem
 * của NW.js: tải archive workshop vào `ugc`, giải nén tạm, chuyển sang `mods_ws`,
 * tạo thumbnail và gọi API UGC publish/update. API public: Greenworks.*.
 */
if (GameFlags.IS_STEAM && PlatformShim.hasNode && PlatformShim.hasNode() && Steam && Steam.isAvailable()) {
  var Greenworks = {};
  (function() {
    function updateLoadingProgress(message, delayMs) { delayMs ? setTimeout(function() { $("#greenworksLoadingProgress").html(message) }, delayMs) : $("#greenworksLoadingProgress").html(message) }

    function reportError(message, shouldFinishSync) { updateLoadingProgress(message);
      console.log(message);!0 === shouldFinishSync && finishSynchronization() }

    function getSubFolders(folderPath) {
      var folders = [];
      if ("undefined" == typeof fsModule) return folders;
      for (var entries = fsModule.readdirSync(folderPath), entryIndex = 0; entryIndex < entries.length; entryIndex++) {
        var entryPath = entries[entryIndex];
        0 <= entryPath.lastIndexOf("/") && entryPath.substring(entryPath.lastIndexOf("/") + 1);
        entryPath = pathModule ? pathModule.resolve(folderPath + "/" + entryPath) : folderPath + "/" + entryPath;
        try { fsModule.statSync(entryPath).isFile() || folders.push(entryPath) } catch (error) {
          reportError(error,
            !1)
        }
      }
      return folders
    }

    function writePackageJson(folderPath, packageJson) { if (packageJson) { var packagePath = pathModule ? pathModule.resolve(folderPath + "/package.json") : folderPath + "/package.json"; return fsModule.writeFileSync(packagePath, JSON.stringify(packageJson, null, 4)) } }

    function getBaseName(filePath) { filePath = filePath.replaceAll("\\", "/"); return filePath.substr(filePath.lastIndexOf("/") + 1) }

    function getNameWithoutExtension(filePath) { filePath = getBaseName(filePath); return 0 <= filePath.lastIndexOf(".") ? filePath.substr(0, filePath.lastIndexOf(".")) : filePath }

    function getFolderName(folderPath) { var resolvedPath = pathModule ? pathModule.resolve(folderPath) : folderPath; return 0 <= resolvedPath.lastIndexOf("/") ? folderPath.substr(resolvedPath.lastIndexOf("/") + 1) : folderPath.substr(resolvedPath.lastIndexOf("\\") + 1) }

    function toFileUri(filePath) { "file:///" != filePath.substring(0, 8) && (filePath = "file:///" + filePath); return filePath }

    function deleteFolderRecursive(folderPath) {
      greenworks.onGoing = !0;
      if (fsModule.existsSync(folderPath)) {
        fsModule.readdirSync(folderPath).forEach(function(entryName, unusedIndex) { greenworks.onGoing = !0; var entryPath = folderPath + "/" + entryName;
          fsModule.lstatSync(entryPath).isDirectory() ? deleteFolderRecursive(entryPath) : fsModule.unlinkSync(entryPath, function(error) { error && reportError(error, !1) }) });
        var retryCount = 0,
          removeFolder = function(pathToRemove) {
            try { greenworks.onGoing = !0, fsModule.rmdirSync(pathToRemove) } catch (syncError) {
              greenworks.onGoing = !0, fsModule.rmdir(pathToRemove, function(asyncError) {
                if (asyncError) {
                  if (("EBUSY" === asyncError.code || "ENOTEMPTY" === asyncError.code) && retryCount < MAX_DELETE_RETRIES) return retryCount++, setTimeout(function() { removeFolder(folderPath) }, 1E3);
                  "EBUSY" === asyncError.code || "ENOTEMPTY" === asyncError.code ? console.log("Warning: Could not remove the folder " + pathToRemove + ", because it is currently locked by GDT. Don't worry, this folder will be deleted on the next start. You can ignore this warning.") :
                    reportError(asyncError, !1)
                }
              })
            }
          };
        folderPath !== tempFolder && removeFolder(folderPath)
      }
    }

    function deleteFile(filePath) { fsModule.existsSync(filePath) && fsModule.unlink(filePath, function(error) { error && reportError(error, !1) }) }

    function extractDownloadedItems(workshopItems, itemIndex) { if (itemIndex >= workshopItems.length) finishSynchronization();
      else { greenworks.onGoing = !0; var item = workshopItems[itemIndex],
          archivePath = ugcFolder + "/" + getBaseName(item.fileName);
        fsModule.existsSync(archivePath) || (missingItems.push(item), extractDownloadedItems(itemIndex + 1)); var archiveBaseName = getNameWithoutExtension(archivePath),
          extractFolder = pathModule ? pathModule.join(tempFolder, archiveBaseName) : tempFolder + "/" + archiveBaseName;
        fsModule.existsSync(extractFolder) || mkdirP.sync(extractFolder);
        updateLoadingProgress("Preparing " + workshopItems[itemIndex].title + " " + Math.round((itemIndex + 1) / workshopItems.length / 2 * 100 + 50) + "%");
        steamApi.Utils.extractArchive(archivePath, extractFolder, "", function() { greenworks.onGoing = !0;
          installExtractedArchive(archivePath, modsFolder, extractFolder, workshopItems, itemIndex) }, function(error) { greenworks.onGoing = !0;
          missingItems.push(item);
          extractDownloadedItems(workshopItems, itemIndex + 1) }) } }

    function installExtractedArchive(archivePath, targetModsFolder, extractFolder, workshopItems, itemIndex) {
      greenworks.onGoing = !0;
      var extractedFolders = getSubFolders(extractFolder),
        extractedFolderName = getFolderName(extractedFolders[0]);
      extractFolder = pathModule ? pathModule.join(extractFolder, extractedFolderName) : extractFolder + "/" + extractedFolderName;
      var targetFolder = pathModule ? pathModule.join(targetModsFolder, extractedFolderName) : targetModsFolder + "/" + extractedFolderName;
      archivePath = getNameWithoutExtension(archivePath);
      archivePath = archivePath.substr(0, archivePath.indexOf("_"));
      targetFolder = extractedFolderName.substr(0, archivePath.length + 1) != archivePath + "_" ? pathModule ? pathModule.join(targetModsFolder, archivePath + "_" + extractedFolderName) : targetModsFolder + "/" + archivePath + "_" + extractedFolderName : pathModule ? pathModule.join(targetModsFolder, extractedFolderName) : targetModsFolder + "/" + extractedFolderName;
      (workshopItems[itemIndex].hasChanged || workshopItems[itemIndex].isNew) && deleteFolderRecursive(targetFolder);
      null == steamApi.Utils.move && (steamApi.Utils.move = function(sourcePath, targetPath, onSuccess, onError) { fsModule.rename(sourcePath, targetPath, function(error) { error ? onError && onError(error) : onSuccess && onSuccess() }) });
      steamApi.Utils.move(extractFolder, targetFolder);
      extractDownloadedItems(workshopItems, itemIndex + 1)
    }

    function synchronizeItems(response) {
      var workshopItems = [];
      response && (workshopItems = response.items ? response.items : response);
      if (response = workshopItems) {
        for (var installedFolders = getSubFolders(modsFolder + "/"), staleFolders = [], folderName = "", folderIndex = 0; folderIndex < installedFolders.length; folderIndex++) {
          folderName = getFolderName(installedFolders[folderIndex]);
          if (0 < response.length)
            for (var itemIndex = 0; itemIndex <
              response.length; itemIndex++)
              if (getNameWithoutExtension(response[itemIndex].fileName).toLowerCase() == folderName.toLowerCase()) { folderName = ""; break } 0 < folderName.length && staleFolders.push(getBaseName(folderName))
        }
        response = staleFolders
      } else response = [];
      if (0 < response.length)
        for (staleFolders = staleFolders = "", installedFolders = 0; installedFolders < response.length; installedFolders++) { greenworks.onGoing = !0;
          staleFolders = ugcFolder + "/" + response[installedFolders] + ".zip";
          deleteFile(staleFolders); if (staleFolders = greenworks.readPackageJsonAsObject(modsFolder + "/" + response[installedFolders])) ModSupport.disableMod({ id: staleFolders.id, active: !0 }), DataStore.commit && DataStore.commit();
          staleFolders = modsFolder + "/" + response[installedFolders];
          staleFolders = pathModule ? pathModule.resolve(staleFolders) : staleFolders;
          deleteFolderRecursive(staleFolders) } 0 < workshopItems.length ? extractDownloadedItems(workshopItems, 0) : finishSynchronization()
    }

    function finishWithError(message) { reportError(message, !0) }

    function updateSynchronizeProgress(progress) {
      var percentText = "";
      progress && (progress.reason && (percentText += "(" + progress.reason + ") "), percentText += progress.value && "undefined" != progress.value ? Math.round(progress.value /
        2) + "%" : "0%");
      updateLoadingProgress(percentText);
      greenworks.onGoing = !0
    }

    function finishSynchronization() { if (!greenworks.skipped && !greenworks.finished) { ModSupport.init();
        greenworks.onGoing = !0; if (0 < missingItems.length) { for (var message = "The following workshop mods could not be found, extracted or loaded:".localize() + "<br><br>", itemIndex = 0; itemIndex < missingItems.length; itemIndex++) message += missingItems[itemIndex].title + "<br>" + missingItems[itemIndex].fileName + "<br><br>";
          CustomAlert.warn(message) } greenworks.finished = !0;
        $("#greenworksLoading").remove();
        deleteFolderRecursive(tempFolder) } }

    function ensureFolders() { try { greenworks.onGoing = !0, fsModule.existsSync(ugcFolder) || mkdirP.sync(ugcFolder), fsModule.existsSync(modsFolder) || mkdirP.sync(modsFolder), fsModule.existsSync(tempFolder) || mkdirP.sync(tempFolder) } catch (error) { reportError(error, !1) } }

    function createThumbnail(imagePath, outputFolder, onSuccess, onError) {
      var imageUri = toFileUri(imagePath),
        imageBaseName = getNameWithoutExtension(imagePath),
        imageElement = new Image;
      imageElement.onload = function() {
        var thumbCanvas = document.createElement("canvas"),
          thumbContext = thumbCanvas.getContext("2d");
        thumbCanvas.width = 120;
        thumbCanvas.height = 120;
        thumbContext.fillStyle = "#000000";
        thumbContext.globalAlpha = 0;
        thumbContext.fillRect(0, 0, 120, 120);
        thumbContext.globalAlpha = 1;
        var sourceCanvas = document.createElement("canvas"),
          sourceContext = sourceCanvas.getContext("2d");
        sourceCanvas.width = this.width;
        sourceCanvas.height = this.height;
        var scaledHeight = this.height / this.width * 120;
        sourceContext.drawImage(imageElement, 0, 0);
        resizeCanvasHermite(sourceCanvas, this.width, this.height, 120, scaledHeight);
        thumbContext.drawImage(sourceCanvas, 0.5 * thumbCanvas.width - 0.5 * sourceCanvas.width, 0.5 * thumbCanvas.height - 0.5 * sourceCanvas.height);
        var pngData = thumbCanvas.toDataURL("image/png"),
          pngData = pngData.replace("data:image/png;base64,", ""),
          pngData = new Buffer(pngData, "base64"),
          thumbnailPath = outputFolder + "/" + imageBaseName + "-Thumbnail.png";
        fsModule.writeFile(thumbnailPath, pngData, function(error) { error ? onError && onError(error) : onSuccess && onSuccess(thumbnailPath) })
      };
      imageElement.src = imageUri
    }

    function resizeCanvasHermite(canvas, sourceWidth, sourceHeight, targetWidth, targetHeight) {
      Date.now();
      for (var sourceImage = canvas.getContext("2d").getImageData(0, 0, sourceWidth, sourceHeight), targetImage = canvas.getContext("2d").getImageData(0, 0, targetWidth, targetHeight), sourceData = sourceImage.data, targetData = targetImage.data, scaleX = sourceWidth / targetWidth, scaleY = sourceHeight / targetHeight, radiusX = Math.ceil(scaleX / 2), radiusY = Math.ceil(scaleY / 2), targetY = 0; targetY < targetHeight; targetY++)
        for (var targetX = 0; targetX < targetWidth; targetX++) {
          for (var targetOffset = 4 * (targetX + targetY * targetWidth), sampleWeight = 0, colorWeight = 0, alphaWeight = 0, red = 0, green = 0, blue = 0, alpha = 0, centerY = (targetY + 0.5) * scaleY, sourceY = Math.floor(targetY * scaleY); sourceY < (targetY + 1) * scaleY; sourceY++)
            for (var centerX = (targetX + 0.5) * scaleX, distanceY = Math.abs(centerY - (sourceY +
                0.5)) / radiusY, distanceY = distanceY * distanceY, sourceX = Math.floor(targetX * scaleX); sourceX < (targetX + 1) * scaleX; sourceX++) { var distanceX = Math.abs(centerX - (sourceX + 0.5)) / radiusX,
                sampleWeight = Math.sqrt(distanceY + distanceX * distanceX); - 1 <= sampleWeight && 1 >= sampleWeight && (sampleWeight = 2 * sampleWeight * sampleWeight * sampleWeight - 3 * sampleWeight * sampleWeight + 1, 0 < sampleWeight && (distanceX = 4 * (sourceX + sourceY * sourceWidth), alpha += sampleWeight * sourceData[distanceX + 3], alphaWeight += sampleWeight, 255 > sourceData[distanceX + 3] && (sampleWeight = sampleWeight * sourceData[distanceX + 3] / 250), red += sampleWeight * sourceData[distanceX], green += sampleWeight * sourceData[distanceX + 1], blue += sampleWeight * sourceData[distanceX + 2], colorWeight += sampleWeight)) } targetData[targetOffset] = red / colorWeight;
          targetData[targetOffset + 1] = green / colorWeight;
          targetData[targetOffset + 2] = blue / colorWeight;
          targetData[targetOffset + 3] = alpha / alphaWeight
        }
      canvas.getContext("2d").clearRect(0, 0, Math.max(sourceWidth, targetWidth), Math.max(sourceHeight, targetHeight));
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      canvas.getContext("2d").putImageData(targetImage, 0, 0)
    }

    function createArchiveAndPublish(options, onProgress, onSuccess) {
      options = $.extend({ outputFile: "", folder: "", name: "", image: "", desc: "" }, options);
      steamApi.Utils.createArchive(options.outputFile,
        options.folder, "", 9,
        function() { steamApi.ugcPublish(options.outputFile, options.name, options.desc, options.image, function(result) { onSuccess && onSuccess(result) }, function(message) { onProgress && onProgress(message) }, function(message) { onProgress && onProgress("Please wait...".localize()) }) },
        function(error) { onProgress && onProgress(e);
          reportError(error, !1) })
    }

    function createArchiveAndPublishUpdate(options, onProgress, onSuccess) {
      options = $.extend({ name: "", desc: "", image: "", folder: "", publishedFileId: 0, outputFile: "" }, options);
      var publishUpdate = function(archivePath) { steamApi.ugcPublishUpdate(options.publishedFileId, archivePath, options.name, options.desc, options.image, function(result) { onSuccess && onSuccess() }, function(message) { onProgress && onProgress(message) }, function(message) { onProgress && onProgress("Please wait...".localize()) }) };
      "" != options.folder.trim() ? steamApi.Utils.createArchive(options.outputFile,
        options.folder, "", 9,
        function() { publishUpdate(options.outputFile) },
        function(error) { onProgress && onProgress(error);
          reportError(error, !1) }) : publishUpdate("")
    }
    var MAX_DELETE_RETRIES = 10,
      greenworks = Greenworks,
      pathModule = require("path"),
      appRoot = pathModule ? pathModule.dirname(process.execPath) : "",
      osxFrameworkSuffix = "/Contents/Frameworks/node-webkit"; - 1 < appRoot.lastIndexOf(osxFrameworkSuffix) ? appRoot = appRoot.substr(0, appRoot.lastIndexOf(osxFrameworkSuffix)) + "/Contents/Resources/app.nw" : (osxFrameworkSuffix = "/Contents/Frameworks/nwjs Framework.framework", -1 < appRoot.lastIndexOf(osxFrameworkSuffix) && (appRoot = appRoot.substr(0, appRoot.lastIndexOf(osxFrameworkSuffix)) + "/Contents/Resources/app.nw"));
    var ugcFolder = pathModule ? pathModule.resolve(appRoot + "/ugc/") : "./ugc/",
      modsFolder = pathModule ? pathModule.resolve(appRoot + "/mods_ws/") : "./mods_ws/",
      tempFolder = pathModule ? pathModule.resolve(appRoot +
        "/temp/") : "./temp/",
      fsModule = require("fs"),
      steamApi = Steam.api,
      missingItems = [];
    // Lấy tên file workshop; `stripExtension` trả tên không có đuôi.
    greenworks.extractFilename = function(filePath, stripExtension) { return stripExtension ? getNameWithoutExtension(filePath) : getBaseName(filePath) };
    // Mở overlay Steam Workshop, có thể truyền publishedFileId để mở item cụ thể.
    greenworks.showOverlay = function() { greenworks.available && (0 < arguments.length ? steamApi.ugcShowOverlay(arguments[0]) : steamApi.ugcShowOverlay()) };
    // Đóng gói folder mod và publish item Workshop mới.
    greenworks.createArchiveAndPublish = function(options, onProgress, onSuccess) {
      if (greenworks.available) {
        options = $.extend({ name: "", desc: "", image: "", folder: "", createImage: !0, updateJson: !0 }, options);
        var steamId = steamApi.getSteamId(),
          folderName = getFolderName(options.folder),
          accountId = "" + steamId.accountId,
          archivePath = steamId.isValid ? folderName.substr(0, accountId.length + 1) != accountId + "_" ? pathModule.join(tempFolder, (steamId.isValid ? accountId + "_" : "") + getFolderName(options.folder) + ".zip") : pathModule.join(tempFolder,
            getFolderName(options.folder) + ".zip") : pathModule.join(tempFolder, +getFolderName(options.folder) + ".zip"),
          outputFile = pathModule ? pathModule.resolve(archivePath) : archivePath,
          sourceFolder = pathModule ? pathModule.resolve(options.folder) : options.folder,
          packageJson = "undefined" !== typeof greenworks.readPackageJsonAsObject(sourceFolder) ? greenworks.readPackageJsonAsObject(sourceFolder) : void 0;
        options.updateJson = options.updateJson && "undefined" !== typeof packageJson;
        !0 === options.updateJson && (packageJson.name = options.name, packageJson.description = options.desc);
        ensureFolders();
        !0 === options.createImage && options.image && "" != options.image.trim() ? createThumbnail(options.image, sourceFolder, function(thumbnailPath) {!0 === options.updateJson && (packageJson.image = getBaseName(thumbnailPath), writePackageJson(sourceFolder, packageJson));
          createArchiveAndPublish({ outputFile: outputFile, folder: sourceFolder, name: options.name, desc: options.desc, image: options.image }, onProgress, onSuccess) }, function(error) {
          onProgress && onProgress(e);
          reportError(error, !1)
        }) : (!0 === options.updateJson && writePackageJson(sourceFolder, packageJson), createArchiveAndPublish({ outputFile: outputFile, folder: sourceFolder, name: options.name, desc: options.desc, image: options.image }, onProgress, onSuccess))
      }
    };
    // Đóng gói folder mod và cập nhật item Workshop đã publish.
    greenworks.createArchiveAndPublishUpdate = function(options, onProgress, onSuccess) {
      if (greenworks.available) {
        options = $.extend({ name: "", desc: "", image: "", pid: "", folder: "", createImage: !0, updateJson: !0 }, options);
        var steamId = steamApi.getSteamId(),
          accountId = "" + steamId.accountId,
          archivePath = "",
          outputFile = "",
          sourceFolder = "";
        "" != options.folder.trim() && (archivePath = getFolderName(options.folder), archivePath = steamId.isValid ? archivePath.substr(0, accountId.length + 1) != accountId + "_" ? pathModule.join(tempFolder, (steamId.isValid ? accountId + "_" : "") + getFolderName(options.folder) + ".zip") : pathModule.join(tempFolder, getFolderName(options.folder) + ".zip") : pathModule.join(tempFolder, +getFolderName(options.folder) + ".zip"), outputFile =
          pathModule ? pathModule.resolve(archivePath) : archivePath, sourceFolder = pathModule ? pathModule.resolve(options.folder) : options.folder);
        var packageJson = "undefined" !== typeof greenworks.readPackageJsonAsObject(sourceFolder) ? greenworks.readPackageJsonAsObject(sourceFolder) : void 0;
        options.updateJson = options.updateJson && "undefined" !== typeof packageJson;
        !0 === options.updateJson && (packageJson.name = options.name, packageJson.description = options.desc);
        ensureFolders();
        !0 === options.createImage && "" != options.image.trim() && "" != options.folder.trim() ? createThumbnail(options.image, sourceFolder, function(thumbnailPath) {!0 === options.updateJson && (packageJson.image = getBaseName(thumbnailPath), writePackageJson(sourceFolder, packageJson));
          createArchiveAndPublishUpdate({ name: options.name, desc: options.desc, image: options.image, folder: sourceFolder, publishedFileId: options.pid, outputFile: outputFile }, onProgress, onSuccess) }, function(error) { onProgress && onProgress(e);
          reportError(error, !1) }) : (!0 ===
          options.updateJson && writePackageJson(sourceFolder, packageJson), createArchiveAndPublishUpdate({ name: options.name, desc: options.desc, image: options.image, folder: sourceFolder, publishedFileId: options.pid, outputFile: outputFile }, onProgress, onSuccess))
      }
    };
    // Danh sách item Workshop đã publish bởi user hiện tại.
    greenworks.getPublishedItems = function(onSuccess) { greenworks.available && steamApi.ugcGetUserItems(0, 0, 3, function(result) { onSuccess && onSuccess(result.items) }, function(error) {}, function(progress) {}) };
    greenworks.onGoing = !1;
    greenworks.finished = !1;
    greenworks.skipped = !1;
    greenworks.skipVisible = !1;
    // Bỏ qua đồng bộ Workshop và khởi tạo ModSupport ngay.
    greenworks.skipSync = function() { finishSynchronization();
      greenworks.skipped = !0 };
    // Watchdog hiển thị nút skip nếu đồng bộ không còn báo tiến độ.
    greenworks.checkIfOngoing = function() {
      if (!greenworks.finished) {
        if (greenworks.onGoing) greenworks.onGoing = !1;
        else if (!greenworks.skipVisible) {
          var skipButton = $("#skipSyncButton");
          skipButton && (skipButton.show().removeClass("hidden").addClass("show"),
            greenworks.skipVisible = !0)
        }
        setTimeout(greenworks.checkIfOngoing, 2E3)
      }
    };
    // Điểm vào lúc splash: xoá temp, tạo folder và gọi Steam sync UGC.
    greenworks.synchronize = function() { try { setTimeout(greenworks.checkIfOngoing, 2E3), missingItems = [], deleteFolderRecursive(tempFolder), ensureFolders(), greenworks.available ? steamApi.ugcSynchronizeItems(ugcFolder, synchronizeItems, finishWithError, updateSynchronizeProgress) : finishSynchronization() } catch (error) { reportError(error, !0) } };
    // Hủy subscribe Workshop item.
    greenworks.unsubscribe = function(itemId, onSuccess, onError) { greenworks.available && steamApi.ugcUnsubscribe(itemId, function(result) { onSuccess(result) }, function(error) { onError(error) }) };
    // Đọc package.json của mod; thử UTF-8, UTF-16LE rồi ASCII để chịu các file user tạo thủ công.
    greenworks.readPackageJsonAsObject = function(folderPath) {
      folderPath = pathModule ? pathModule.resolve(folderPath + "/package.json") : folderPath + "/package.json";
      if (fsModule.existsSync(folderPath)) {
        var packageText = fsModule.readFileSync(folderPath, "utf8"),
          packageText = packageText.replace(/^\uFEFF/, "");
        try { return JSON.parse(packageText) } catch (utf8Error) {
          packageText = fsModule.readFileSync(folderPath,
            "utf16le"), packageText = packageText.replace(/^\uFEFF/, "")
        }
        try { return JSON.parse(packageText) } catch (utf16Error) { packageText = fsModule.readFileSync(folderPath, "ascii") }
        try { return JSON.parse(packageText) } catch (asciiError) { console.log("Could not parse JSON at " + folderPath + ". The system reported: " + asciiError) }
      }
    };
    greenworks.available = !1;
    pathModule && fsModule && mkdirP && steamApi ? greenworks.available = steamApi.initAPI() : reportError("Greenworks requirements missing!".localize(), !0)
  })()
};
